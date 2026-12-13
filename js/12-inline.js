/* Recording notice in the dynamic island (4 seconds). Shown after sign-in and on every section jump. */
(function () {
  if (window.__recNoticeInit) return;
  window.__recNoticeInit = true;
  const MSG = "Your Work is Being Recorded On Hari's Cloud Storage";
  let sections = 0, lastKey = '';
  function notify(withCount) {
    if (typeof window.islandToast !== 'function') return;
    const text = withCount && sections > 0 ? MSG + ' \u00b7 ' + sections + (sections === 1 ? ' section' : ' sections') : MSG;
    window.islandToast(text, 'gold', { ms: 4000 });
  }
  /* Sign-in: login overlay hides */
  const lo = document.getElementById('loginOverlay');
  if (lo) {
    let shown = lo.style.display !== 'none';
    new MutationObserver(() => {
      const now = lo.style.display !== 'none';
      if (shown && !now) setTimeout(() => notify(false), 1200);
      shown = now;
    }).observe(lo, { attributes: true, attributeFilter: ['style'] });
  }
  /* Jump to any option: sidebar tabs and the island's "Jump to" list */
  function onJump(e) {
    const el = e.target.closest && e.target.closest('[data-tab], .island-nav-item, .island-nav button, .island-nav a, #islandNav > *');
    if (!el) return;
    const key = (el.dataset && el.dataset.tab) || el.textContent.trim();
    if (!key || key === lastKey) return;
    lastKey = key;
    sections++;
    setTimeout(() => notify(true), 250);
  }
  document.addEventListener('click', onJump, true);
})();
