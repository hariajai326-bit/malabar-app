/* Sidebar entry for Hm Records: opens the same panel the Dynamic Island chip opens. Separate from app code. */
(function () {
  const link = document.getElementById('navHmRecordsLink');
  if (!link) return;
  link.addEventListener('click', function (e) {
    e.preventDefault();
    const chip = document.querySelector('#islandNav .island-chip[data-tab="hm-records"]');
    if (!chip) return;
    chip.click();
    const li = document.getElementById('navHmRecordsLi');
    if (li) li.classList.add('active');
  });
})();
