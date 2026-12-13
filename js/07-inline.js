    (function lampStartOn() {
        var o = document.getElementById('loginOverlay'), t = document.getElementById('lampThread');
        if (!o || !t) return;
        setTimeout(function () { if (!o.classList.contains('lamp-on')) t.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true })); }, 250);
    })();
