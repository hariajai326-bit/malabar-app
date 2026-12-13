/* Hamburger: collapses / expands the sidebar. Separate from app code. */
(function () {
  if (window.__sidebarToggleInit) return;
  window.__sidebarToggleInit = true;
  const btn = document.getElementById('sidebarToggleBtn');
  if (!btn) return;
  btn.addEventListener('click', function () {
    document.body.classList.toggle('sidebar-collapse');
  });
})();
