// =====================================================================
// CAT WAVES 8b. KEEPING THE FIGHT IN VIEW: where notes go, the pack attack banner, and how a run that didn't work out ends
// =====================================================================
{ const st = document.createElement('style'); st.textContent = `
  /* the wave and how far you've got: on a strip of its own, so it can be read over anything */
  #cwTop { top: 0; box-sizing: border-box; padding: 7px 20px 13px; border-radius: 0 0 18px 18px; background: linear-gradient(180deg, rgba(12,9,32,.8), rgba(12,9,32,.5)); } #cwBar { background: rgba(255,255,255,.2); }
  /* cats arrive from the top of the screen, so nothing sits there: notes go down the right, tips and captions along the bottom */
  #cwTw, #cwHud:has(#cwBoss:not(.hidden)) #cwTw { left: auto; right: 14px; top: 136px; max-width: min(290px, 30vw); padding: 7px 16px 9px; text-align: right; transform: translate(26px, 0); border-width: 0 4px 0 0; border-radius: 12px 4px 4px 12px; background: linear-gradient(90deg, rgba(12,9,32,.6), rgba(12,9,32,.88)); } #cwTw.on, #cwHud:has(#cwBoss:not(.hidden)) #cwTw.on { transform: none; } #cwTw b { font-size: 1.14rem; line-height: 1.15; } #cwTw i { font-size: .82rem; }
  #cwChain, #cwHud:has(#cwBoss:not(.hidden)) #cwChain { left: auto; right: 14px; top: 136px; transform: none; box-sizing: border-box; min-width: 0; width: min(226px, 32vw); max-width: none; padding: 7px 12px 11px; border-radius: 14px; font-size: 1em; } #cwChain b { font-size: .98rem; line-height: 1.15; } #cwChain div { flex-wrap: wrap; gap: 4px; } #cwChain div i { display: none; } #cwChain span { width: 30px; height: 30px; line-height: 25px; font-size: 1rem; box-sizing: border-box; } #cwChain small { font-size: .76rem; }
  body:has(#cwChain:not(.hidden)) #cwTw, #cwHud:has(#cwBoss:not(.hidden)):has(#cwChain:not(.hidden)) #cwTw { top: 262px; }
  body.inAir #killfeed > :nth-child(n+4) { display: none; } body.inAir #coach { top: auto; bottom: 62px; } body.inAir #announce { top: auto !important; bottom: 118px; font-size: 1.3rem !important; } #cwHud #cwToast { top: auto; bottom: 172px; }
  /* everybody's in: a ribbon across the bottom, not a curtain over the whole screen */
  #cwFuse { inset: auto 0 9% 0; height: 158px; } #cwFuse .bar { display: none; } #cwFuse::before { content: ''; position: absolute; left: 0; right: 0; top: 34px; bottom: 0; background: linear-gradient(90deg, transparent, rgba(60,16,92,.86) 24%, rgba(60,16,92,.86) 76%, transparent); transform: scaleX(0); transition: transform .28s cubic-bezier(.2, 1, .3, 1); } #cwFuse.on::before { transform: none; }
  #cwFuse .who { top: 14px; } #cwFuse .who p { padding: 3px 13px 3px 9px; border-width: 2px; } #cwFuse .who span { font-size: 1.15rem; } #cwFuse .who b { font-size: .9rem; } #cwFuse h2 { top: 64px; font-size: clamp(1.4rem, 3.5vw, 2.7rem); -webkit-text-stroke-width: 1.5px; text-shadow: 0 3px 0 #ff3f94, 0 8px 20px #000a; } #cwFuse h2 small { font-size: .42em; }
  #cwHud:has(#cwBoss:not(.hidden)) #cwFuse { bottom: 13%; } #cwHud:has(#cwFuse.on) #cwChain, #cwHud:has(#cwFuse.on) #cwToast, body:has(#cwFuse.on) #announce, body:has(#cwFuse.on) #coach { visibility: hidden; }
  @media (max-width: 760px), (max-height: 520px) {
    #cwTop { padding: 5px 12px 11px; } #cwTw, #cwHud:has(#cwBoss:not(.hidden)) #cwTw, #cwChain, #cwHud:has(#cwBoss:not(.hidden)) #cwChain { right: 62px; top: 98px; max-width: 200px; } #cwCombo { right: 62px; top: 34px; } #cwCombo b { font-size: 1.8rem; } #cwChain, #cwHud:has(#cwBoss:not(.hidden)) #cwChain { width: 164px; padding: 5px 8px 9px; } #cwChain b { font-size: .82rem; } #cwChain span { width: 26px; height: 26px; line-height: 21px; font-size: .85rem; } #cwTw b { font-size: .92rem; } #cwTw i { font-size: .72rem; } body:has(#cwChain:not(.hidden)) #cwTw, #cwHud:has(#cwBoss:not(.hidden)):has(#cwChain:not(.hidden)) #cwTw { top: 194px; }
    body.inAir #coach { bottom: 10px; width: min(360px, 44vw); } body.inAir #coach span { font-size: .74rem; } body.inAir #announce { bottom: 58px; font-size: .95rem !important; } #cwHud #cwToast { top: auto; bottom: 92px; font-size: .82rem; } #cwFuse { height: 116px; } #cwFuse .who { top: 6px; } #cwFuse h2 { top: 46px; font-size: 1.3rem; }
  }
  @media (max-width: 520px) and (orientation: portrait) { #cwTw, #cwHud:has(#cwBoss:not(.hidden)) #cwTw, #cwChain, #cwHud:has(#cwBoss:not(.hidden)) #cwChain { right: 12px; top: 150px; } body:has(#cwChain:not(.hidden)) #cwTw, #cwHud:has(#cwBoss:not(.hidden)):has(#cwChain:not(.hidden)) #cwTw { top: 246px; } body.inAir #coach { bottom: 268px; width: 84vw; } body.inAir #announce { bottom: 320px; } #cwHud #cwToast { top: auto; bottom: 356px; } #cwFuse, #cwHud:has(#cwBoss:not(.hidden)) #cwFuse { bottom: 270px; } }
`; document.head.appendChild(st); }

// the cats won: whoever did best still gets the podium, but nobody's a champion and nobody throws confetti
{ const b = buildPodium; buildPodium = function (w) {
  b(w); if (mode !== 'waves' || cw.won || state === 'menu' || !podium) return; confetti.forEach(c => scene.remove(c.mesh)); confetti = []; $('killfeed').textContent = '';
  podium.group.traverse(o => { if (o.isSprite && o.material.map) { const t = labelTex('🐾 TOP DOG', '#8fd8ff'); if (t.isTexture) { o.material.map = t; o.material.needsUpdate = true; } } });
}; }
