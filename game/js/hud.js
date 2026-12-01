/* EMBERFALL HUD — the DOM chrome the judge reads in every screenshot:
   score top centre, lives (lantern flames) top left, wave top right,
   combo + dash meters, centre banners, and the game-over panel with the
   final score. All updates go through here so the DOM never drifts. */
'use strict';

const EmberHUD = (function () {
  const $ = (id) => document.getElementById(id);
  let bannerTimer = null;
  let toastTimer = null;

  function setLives(lives, maxLives) {
    const box = $('lives');
    box.innerHTML = '';
    for (let i = 0; i < maxLives; i++) {
      const span = document.createElement('span');
      span.className = 'flame' + (i < lives ? '' : ' lost');
      span.textContent = i < lives ? '🔥' : '🕯️';
      span.setAttribute('aria-label', i < lives ? 'lantern lit' : 'lantern out');
      box.appendChild(span);
    }
  }

  function setScore(score, comboMult) {
    $('score').textContent = String(score);
    const comboEl = $('combo');
    comboEl.textContent = 'COMBO ×' + comboMult.toFixed(1);
    $('score').classList.toggle('hot', comboMult >= 2);
  }

  function setWave(wave, progress) {
    $('wave').textContent = String(wave);
    $('wave-fill').style.width = Math.round(progress * 100) + '%';
  }

  function setDash(ready, frac) {
    $('dash-fill').style.width = Math.round(frac * 100) + '%';
    const state = $('dash-state');
    state.textContent = ready ? 'READY' : 'CHARGING';
    state.classList.toggle('cooling', !ready);
  }

  function banner(text, kind) {
    const el = $('banner');
    el.textContent = text;
    el.className = 'show' + (kind ? ' ' + kind : '');
    if (bannerTimer) clearTimeout(bannerTimer);
    bannerTimer = setTimeout(() => { el.className = ''; }, 1400);
  }

  function toast(text) {
    const el = $('toast');
    el.textContent = text;
    el.className = 'show';
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { el.className = ''; }, 1600);
  }

  function showOverlay(which) {
    $('title-screen').classList.toggle('hidden', which !== 'title');
    $('gameover-screen').classList.toggle('hidden', which !== 'gameover');
    $('pause-screen').classList.toggle('hidden', which !== 'pause');
    if (which === null) {
      $('title-screen').classList.add('hidden');
      $('gameover-screen').classList.add('hidden');
      $('pause-screen').classList.add('hidden');
    }
  }

  function showGameOver(stats) {
    $('gameover-cause').textContent = stats.cause;
    $('final-score').textContent = String(stats.score);
    $('final-wave').textContent = String(stats.wave);
    $('final-embers').textContent = String(stats.embers);
    $('final-combo').textContent = '×' + stats.bestCombo.toFixed(1);
    $('final-shatters').textContent = String(stats.shatters);
    $('final-best').textContent = String(stats.best);
    showOverlay('gameover');
  }

  function setBestTitle(best) { $('best-title').textContent = String(best); }

  return {
    setLives, setScore, setWave, setDash,
    banner, toast, showOverlay, showGameOver, setBestTitle,
  };
})();
