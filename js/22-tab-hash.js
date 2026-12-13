/* keeps the address bar (#section) in step with the section the user is on,
   so refreshing or reopening the link in a new tab returns to the same section */
(function () {
    let ready = false;   /* ignore the page's own start-up switch so the link's #section is kept */
    setTimeout(function () { ready = true; }, 1500);
    function syncTabHash() {
        if (!ready) return;
        const activeLink = document.querySelector('.sidebar-menu > li.active > a[data-tab]');
        if (!activeLink) return;
        const tab = activeLink.getAttribute('data-tab');
        if (tab && /^[a-z-]+$/.test(tab) && location.hash !== '#' + tab) {
            history.replaceState(null, '', location.pathname + location.search + '#' + tab);
        }
    }
    document.addEventListener('click', function () { setTimeout(syncTabHash, 0); }, true);
    const menu = document.querySelector('.sidebar-menu');
    if (menu && window.MutationObserver) {
        new MutationObserver(syncTabHash).observe(menu, { subtree: true, attributes: true, attributeFilter: ['class'] });
    }
})();
