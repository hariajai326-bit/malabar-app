/* the Settings sidebar option opens the same window the paint-brush button used to open */
(function () {
    var link = document.getElementById('navSettingsLink'), btn = document.getElementById('themeSettingsBtn');
    if (link && btn) link.addEventListener('click', function (e) { e.preventDefault(); btn.click(); });
})();
