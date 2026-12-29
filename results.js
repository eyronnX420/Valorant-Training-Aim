// Reaction time and results screen. Load AFTER script.js.
let rxTimes = [], rxSeen = new Set(), rxKills = 0, rxPlayed = 0, rxLast = performance.now();

const rxBox = document.createElement('div');
rxBox.style.cssText = 'margin:8px 0;text-align:center;font-size:14px;line-height:1.6';
rxBox.hidden = true;
document.getElementById('info').after(rxBox);

(function rxClock() {
  const now = performance.now();
  if (state === 'playing') rxPlayed += now - rxLast;
  rxLast = now;
  if (state !== 'over') rxBox.hidden = true;
  requestAnimationFrame(rxClock);
})();

const rxStart = startGame, rxDamage = damageBot, rxElim = registerElimination, rxEnd = endGame;

startGame = function () {
  rxTimes = []; rxSeen = new Set(); rxKills = 0; rxPlayed = 0;
  rxStart();
};

// Reaction time = from the target appearing to your first hit on it
damageBot = function (bot, ...rest) {
  if (bot && !rxSeen.has(bot)) {
    rxSeen.add(bot);
    rxTimes.push(performance.now() - bot.userData.born);
  }
  return rxDamage(bot, ...rest);
};

registerElimination = function (headshot) {
  rxKills++;
  return rxElim(headshot);
};

endGame = function () {
  rxEnd();
  const avg = rxTimes.length ? Math.round(rxTimes.reduce((a, b) => a + b, 0) / rxTimes.length) : null;
  const best = rxTimes.length ? Math.round(Math.min(...rxTimes)) : null;
  const hsRate = hits ? Math.min(100, Math.round(heads / hits * 100)) : 0;
  const kps = rxPlayed ? (rxKills / (rxPlayed / 1000)).toFixed(2) : '0.00';

  let history = [];
  try { history = JSON.parse(localStorage.getItem('rx_history')) || []; } catch (e) {}
  history = [...history, score].slice(-10);
  try { localStorage.setItem('rx_history', JSON.stringify(history)); } catch (e) {}
  const top = Math.max(1, ...history);
  const bars = history.map(s =>
    '<div title="' + Number(s) + '" style="width:14px;background:#ff4655;height:' +
    Math.max(2, Number(s) / top * 48) + 'px"></div>').join('');

  rxBox.innerHTML =
    'Avg reaction: <b>' + (avg === null ? '-' : avg + ' ms') + '</b> | Fastest: <b>' +
    (best === null ? '-' : best + ' ms') + '</b><br>Headshot rate: <b>' + hsRate +
    '%</b> | Misses: <b>' + Math.max(0, shots - hits) + '</b> | Kills/sec: <b>' + kps +
    '</b><br>Last ' + history.length + ' runs' +
    '<div style="display:flex;gap:4px;justify-content:center;align-items:flex-end;height:50px">' + bars + '</div>';
  rxBox.hidden = false;
};
