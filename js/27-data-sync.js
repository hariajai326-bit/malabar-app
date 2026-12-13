/* Saves the app's browser data (print history, settings) to the server, per user.
   The app itself is not changed: its existing localStorage calls are mirrored here.
   Only the keys listed below are synced. */
(function () {
    var KEYS = ['rkr_print_history', 'rkr_custom_preset', 'rkr_preview_cols', 'rkr_selected_font', 'rkr_preview_shape_v2'];
    var ENDPOINT = '/.netlify/functions/auth';
    var token = function () { return localStorage.getItem('rkr_token') || ''; };
    var rawSet = Storage.prototype.setItem;

    /* 1. before the app starts: pull this user's saved data into localStorage (synchronous, so the app reads it at start) */
    if (token() && localStorage.getItem('rkr_auth') === 'true') {
        try {
            var xhr = new XMLHttpRequest();
            xhr.open('POST', ENDPOINT, false);
            xhr.setRequestHeader('Content-Type', 'application/json');
            xhr.send(JSON.stringify({ action: 'data_get', token: token() }));
            var r = JSON.parse(xhr.responseText || '{}');
            if (r.ok && r.data) {
                KEYS.forEach(function (k) { if (r.data[k] !== undefined) rawSet.call(localStorage, k, r.data[k]); });
            }
        } catch (e) { /* offline or not logged in: app starts with local data only */ }
    }

    /* 2. mirror every save of these keys to the server */
    var pending = {};
    var timer = null;
    function flush() {
        var t = token();
        if (!t) return;
        Object.keys(pending).forEach(function (k) {
            var value = pending[k];
            delete pending[k];
            fetch(ENDPOINT, { method: 'POST', headers: { 'Content-Type': 'application/json' }, keepalive: true,
                body: JSON.stringify({ action: 'data_set', token: t, key: k, value: value }) }).catch(function () {});
        });
    }
    Storage.prototype.setItem = function (key, value) {
        var result = rawSet.call(this, key, value);
        if (this === localStorage && KEYS.indexOf(key) !== -1) {
            pending[key] = String(value);
            clearTimeout(timer);
            timer = setTimeout(flush, 800);
        }
        return result;
    };
    window.addEventListener('pagehide', flush);
})();
