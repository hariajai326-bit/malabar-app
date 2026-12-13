/* every toast stays for 5 seconds */
(function () {
    var orig = window.islandToast;
    if (typeof orig !== 'function') return;
    window.islandToast = function (msg, type, opts) {
        if (String(msg).indexOf('Your Work is Being Recorded') === 0) return;   /* this notice is no longer shown */
        var o = {}; if (opts) for (var k in opts) o[k] = opts[k]; o.ms = 5000;
        return orig.call(this, msg, type, o);
    };
})();
