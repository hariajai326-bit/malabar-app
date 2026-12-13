/* Green session icon in the top bar: click to expand the elapsed time since sign-in. Separate from app code. */
(function () {
  if (window.__sessTimerInit) return;
  window.__sessTimerInit = true;
  const css = `
    .pp-sess{height:34px;min-width:34px;display:inline-flex;align-items:center;justify-content:center;gap:0;padding:0 9px;
      border-radius:999px;cursor:pointer;background:rgba(22,163,74,.12);border:1px solid rgba(22,163,74,.45);color:#15803d;
      font:700 12px/1 ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;letter-spacing:.06em;overflow:hidden;
      transition:max-width .35s ease,padding .35s ease,gap .35s ease;max-width:34px;white-space:nowrap;vertical-align:middle;}
    .pp-sess .pp-sess-dot{width:8px;height:8px;border-radius:50%;background:#16a34a;box-shadow:0 0 0 3px rgba(22,163,74,.22);flex:0 0 auto;}
    .pp-sess .pp-sess-time{opacity:0;transition:opacity .25s ease;}
    .pp-sess.open{max-width:150px;gap:8px;padding:0 12px;}
    .pp-sess.open .pp-sess-time{opacity:1;}
    @media print{.pp-sess{display:none !important;}}`;
  const st = document.createElement('style');
  st.textContent = css;
  document.head.appendChild(st);

  let start = Date.now();
  const lo = document.getElementById('loginOverlay');
  if (lo) {
    let shown = lo.style.display !== 'none';
    new MutationObserver(() => {
      const now = lo.style.display !== 'none';
      if (shown && !now) start = Date.now();   /* sign-in completed */
      shown = now;
    }).observe(lo, { attributes: true, attributeFilter: ['style'] });
  }

  const btn = document.createElement('button');
  btn.type = 'button';
  btn.className = 'pp-sess';
  btn.title = 'Session time';
  btn.setAttribute('aria-label', 'Session time');
  btn.innerHTML = '<span class="pp-sess-dot"></span><span class="pp-sess-time">00:00:00</span>';
  const timeEl = btn.querySelector('.pp-sess-time');
  btn.classList.add('open');   /* always shown: green dot + running countdown, no expand on click */

  const pad = n => String(n).padStart(2, '0');
  function fmt(ms) {
    const t = Math.floor(ms / 1000);
    return pad(Math.floor(t / 3600)) + ':' + pad(Math.floor((t % 3600) / 60)) + ':' + pad(t % 60);
  }
  function place() {
    const bar = document.querySelector('.sidebar-toolbar');
    if (bar && btn.parentNode !== bar) bar.appendChild(btn);
  }
  setInterval(() => {
    timeEl.textContent = fmt(Date.now() - start);
    place();
  }, 1000);
  timeEl.textContent = fmt(0);
  place();
})();
