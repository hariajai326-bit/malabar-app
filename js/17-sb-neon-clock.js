(function () {
    var H = document.getElementById('sncH'), M = document.getElementById('sncM'), S = document.getElementById('sncS');
    var hr = document.getElementById('sncHr'), mi = document.getElementById('sncMin'), ap = document.getElementById('sncAp');
    if (!H) return;
    function tick() {
        var d = new Date(), h = d.getHours(), m = d.getMinutes(), sec = d.getSeconds();
        H.setAttribute('transform', 'rotate(' + (((h % 12) + m / 60) * 30) + ' 60 60)');
        M.setAttribute('transform', 'rotate(' + ((m + sec / 60) * 6) + ' 60 60)');
        S.setAttribute('transform', 'rotate(' + (sec * 6) + ' 60 60)');
        hr.textContent = (h % 12) || 12; mi.textContent = (m < 10 ? '0' : '') + m; ap.textContent = h < 12 ? 'AM' : 'PM';
    }
    tick(); setInterval(tick, 1000);
})();
