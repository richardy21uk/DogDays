lifetime.bones = lifetime.bones || 0; if (!Array.isArray(lifetime.bought)) lifetime.bought = [];
function priceOf(k, item) { if (item.need && item.need[0] === 'buy') return item.need[1]; const i = COS[k].indexOf(item); const base = { wins: 25, kills: 4, dailies: 30, matches: 8, xp: 0.2 }[item.need && item.need[0]] || 10; return Math.max(40, Math.min(600, Math.round(((item.need ? item.need[1] : 3) * base + i * 10) / 10) * 10)); }
{ const bAX = awardXP; awardXP = function (kills, won) {
  const r = bAX(kills, won); const gain = 15 + (kills | 0) * 4 + (won ? 30 : 0); lifetime.bones += gain; store('stats', lifetime);
  const el = $('unlocks'); if (el) { const d = document.createElement('div'); d.className = 'xpGain'; d.textContent = `+${gain} 🦴 bones (you have ${lifetime.bones}) — spend them in the Wardrobe`; el.prepend(d); }
  return r;
}; }
{ const bRW = renderWardrobe; renderWardrobe = function () {
  bRW();
  $('lifeStats').innerHTML = `Lifetime: ${lifetime.kills} kills • ${lifetime.wins} wins • ${lifetime.matches} matches &nbsp; <b class="boneBal">🦴 ${lifetime.bones} bones</b>`;
  const rows = [...document.querySelectorAll('#wardrobeRows .row')];
  COS_KEYS.forEach((k, ri) => {
    const row = rows[ri]; if (!row) return; const btns = [...row.querySelectorAll('button')];
    COS[k].forEach((item, j) => {
      const b = btns[j]; if (!b || cosUnlocked(item) || item.only) return;
      const price = priceOf(k, item), can = lifetime.bones >= price;
      const buy = document.createElement('button'); buy.className = 'buyBtn'; buy.disabled = !can;
      buy.textContent = `🦴 ${price}`; buy.title = can ? `Buy ${item.name}` : `You need ${price - lifetime.bones} more bones`;
      buy.addEventListener('click', () => { if (lifetime.bones < price) return; lifetime.bones -= price; lifetime.bought.push(item.id); store('stats', lifetime); wplay('uiBuy', 1, 1, 0); renderWardrobe(); });
      b.after(buy);
    });
  });
}; }

// ================= ACCESSIBILITY =================
