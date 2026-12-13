/* Hamburger icon drawn without Font Awesome. The button and its click code are unchanged. */
(function () {
    var btn = document.getElementById('sidebarToggleBtn');
    if (!btn || btn.querySelector('.dh')) return;
    var icon = document.createElement('span');
    icon.className = 'dh';
    icon.setAttribute('aria-hidden', 'true');
    for (var i = 0; i < 3; i++) icon.appendChild(document.createElement('span'));
    btn.appendChild(icon);
    btn.setAttribute('aria-label', 'Toggle sidebar');
})();
