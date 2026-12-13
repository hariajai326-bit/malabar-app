/* Neon ring clock in the sidebar. Separate from app code. */
(function () {
    var box = document.getElementById('sbNeonClock');
    if (!box) return;
    var wrap = document.createElement('div');
    wrap.className = 'sbr';
    function ring(label, color) {
        var el = document.createElement('div');
        el.className = 'sbr-ring';
        el.style.setProperty('--c', color);
        el.innerHTML = '<svg viewBox="0 0 100 100"><circle class="sbr-track" cx="50" cy="50" r="45"/><circle class="sbr-arc" cx="50" cy="50" r="45" pathLength="100"/></svg>' +
            '<span class="sbr-text"><b></b>' + (label ? '<small>' + label + '</small>' : '') + '</span>';
        wrap.appendChild(el);
        var arc = el.querySelector('.sbr-arc'), num = el.querySelector('b');
        return function (text, part) {
            num.textContent = text;
            arc.style.strokeDashoffset = 100 - part * 100;
            arc.style.visibility = part ? 'visible' : 'hidden';
        };
    }
    var hours = ring('HRS', '#19e6ff'), mins = ring('MIN', '#ff2fd0'), secs = ring('SEC', '#59ff5a'), ampm = ring('', '#ffb01f');
    box.appendChild(wrap);
    function two(n) { return (n < 10 ? '0' : '') + n; }
    function tick() {
        var d = new Date(), h = d.getHours(), m = d.getMinutes(), s = d.getSeconds(), h12 = (h % 12) || 12;
        hours(two(h12), h12 / 12);
        mins(two(m), m / 60);
        secs(two(s), s / 60);
        ampm(h < 12 ? 'AM' : 'PM', 1);
    }
    tick(); setInterval(tick, 1000);
})();
