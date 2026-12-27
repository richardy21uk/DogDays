"""Makes the DogDays sound effects from sounds.json with Stable Audio Open 1.0. Safe to stop and run again: finished ones are kept.
To redo one, delete its files from the sfx folder and run again. To change what it sounds like, edit its "prompt" in sounds.json."""
import json, random, sys, time
from pathlib import Path
import numpy as np, soundfile as sf

HERE = Path(__file__).resolve().parent
OUT = HERE / "sfx"
REPO = "stabilityai/stable-audio-open-1.0"
BAD = "music, melody, speech, talking, background noise, hiss, hum, room echo, distortion, low quality"
TRIES, BATCH, STEPS = 3, 4, 100      # up to this many goes at a sound, this many at once


def tidy(x, sr, secs):
    """One clean event: mono, no silence in front, faded out, even loudness. None if there's nothing usable in it."""
    x = np.nan_to_num(np.asarray(x, np.float64)); x = x.mean(axis=0) if x.ndim > 1 else x
    if len(x) < sr // 20 or np.abs(x).max() < 0.01: return None
    x = x - x.mean(); hop = sr // 100
    e = np.sqrt((x[: len(x) // hop * hop].reshape(-1, hop) ** 2).mean(axis=1)); top = e.max(); on = np.flatnonzero(e > top * 0.08)
    a = max(0, on[0] - 1); z = min(len(e), a + int(secs * 100 * 1.3)); live = np.flatnonzero(e[a:z] > top * 0.02); z = a + live[-1] + 2
    y = x[a * hop : z * hop].copy()
    if len(y) < sr // 25: return None
    n = min(len(y) // 3, int(0.06 * sr)); y[-n:] *= np.cos(np.linspace(0, np.pi / 2, n)) ** 2; k = min(len(y) // 4, sr // 500); y[:k] *= np.linspace(0, 1, k)
    return (y * (0.9 / np.abs(y).max())).astype(np.float32)


def clean(y, sr):
    """0 to 1: does it stand out from silence, and does it end?"""
    hop = sr // 100; e = np.sqrt((y[: len(y) // hop * hop].reshape(-1, hop) ** 2).mean(axis=1)); quiet = np.percentile(e, 5) / e.max(); end = e[-3:].mean() / e.max()
    return float(np.clip(1 - quiet * 1.5 - end, 0, 1))


def judge(dev):
    """How well does a sound match its description? Uses CLAP, which listens to sounds and reads words."""
    import torch, librosa
    from transformers import ClapModel, ClapProcessor
    name = "laion/clap-htsat-unfused"; net = ClapModel.from_pretrained(name).to(dev).eval(); proc = ClapProcessor.from_pretrained(name)
    def match(text, takes, sr):
        a = [librosa.resample(np.pad(t, (0, max(0, sr - len(t)))), orig_sr=sr, target_sr=48000) for t in takes]
        q = proc(text=[text], audios=a, sampling_rate=48000, return_tensors="pt", padding=True).to(dev)
        with torch.no_grad(): r = net(**q)
        return (r.audio_embeds @ r.text_embeds.T).squeeze(-1).float().cpu().numpy().reshape(-1)
    return match


def maker(dev):
    import torch
    from diffusers import StableAudioPipeline
    pipe = StableAudioPipeline.from_pretrained(REPO, torch_dtype=torch.float16 if dev == "cuda" else torch.float32).to(dev); pipe.set_progress_bar_config(disable=True)
    def make(prompt, secs, n, seed):
        r = pipe(prompt, negative_prompt=BAD, num_inference_steps=STEPS, audio_end_in_s=secs, num_waveforms_per_prompt=n, generator=torch.Generator(dev).manual_seed(seed))
        return [w.float().cpu().numpy() for w in r.audios]
    return make, pipe.vae.sampling_rate


def run(sounds, make, sr, match, out=OUT):
    out.mkdir(exist_ok=True); rep = out / "report.json"; report = json.loads(rep.read_text(encoding="utf-8")) if rep.exists() else {}
    files = lambda s: [out / f"{s['name']}-{i + 1}.mp3" for i in range(s["takes"])]
    todo = [s for s in sorted(sounds, key=lambda s: s["rank"]) if not all(f.exists() for f in files(s))]
    print(f"{len(sounds)} sounds, {len(todo)} to make"); t0 = time.time()
    for n, s in enumerate(todo, 1):
        plain = s["prompt"].split(", cartoon game")[0]; pool = []
        for _ in range(TRIES):
            got = [tidy(w, sr, s["secs"]) for w in make(s["prompt"], max(1.5, s["secs"]), BATCH, random.SystemRandom().randrange(2**31))]; got = [g for g in got if g is not None]
            if got: pool += [(float(m) + 0.15 * clean(g, sr), float(m), g) for m, g in zip(match(plain, got, sr), got)]
            if sum(p[1] > 0.3 for p in pool) >= s["takes"] + 2: break
        pool.sort(key=lambda p: -p[0])
        if len(pool) < s["takes"]: print(f"[{n}/{len(todo)}] NOT ENOUGH  {s['name']}"); continue
        for f, (_, m, y) in zip(files(s), pool): sf.write(f, y, sr, format="MP3")
        best = [round(p[1], 2) for p in pool[: s["takes"]]]; report[s["name"]] = dict(match=best, ok=min(best) > 0.2, prompt=s["prompt"]); rep.write_text(json.dumps(report, indent=1), encoding="utf-8")
        print(f"[{n}/{len(todo)}] {'ok   ' if min(best) > 0.2 else 'CHECK'} {s['name']:<10} {s['where']} | {(time.time() - t0) / n * (len(todo) - n) / 60:.0f} min left", flush=True)
    done = sum(all(f.exists() for f in files(s)) for s in sounds); (out / "DONE.txt").write_text(f"{done} of {len(sounds)} sounds, {sum(not r['ok'] for r in report.values())} to check"); print(f"DONE: {done} of {len(sounds)}")


if __name__ == "__main__":
    import torch
    dev = "cuda" if torch.cuda.is_available() else "cpu"; print("Loading on", dev); sounds = json.loads((HERE / "sounds.json").read_text(encoding="utf-8"))
    try: make, sr = maker(dev)
    except Exception as e:
        if any(k in str(e).lower() for k in ("gated", "401", "403", "authoriz", "restricted")): print("\nHugging Face won't hand over the model yet. See step 1 in READ ME.txt, then run this again."); sys.exit(2)
        raise
    run(sounds, make, sr, judge(dev))
