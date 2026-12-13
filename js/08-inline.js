    /* brick colours follow the Settings colour: login wall (navy until a colour is chosen) + app wall */
    (function brickTheme() {
        var DEF = '#c2266e', prev = window.mbcApplyThemeColor;
        function rgb(h) { h = h.replace('#', ''); if (h.length === 3) h = h.split('').map(function (c) { return c + c; }).join(''); var n = parseInt(h, 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; }
        function mix(h, t, r) { var a = rgb(h), b = rgb(t); return '#' + [0, 1, 2].map(function (i) { return Math.max(0, Math.min(255, Math.round(a[i] + (b[i] - a[i]) * r))).toString(16).padStart(2, '0'); }).join(''); }
        function paint(hex) {
            var st = document.documentElement.style;
            
            
            if (String(hex).toLowerCase() === DEF) { ['--wall-a', '--wall-b', '--wall-c'].forEach(function (k) { st.removeProperty(k); }); }
            else { st.setProperty('--wall-a', mix(hex, '#000000', 0.50)); st.setProperty('--wall-b', mix(hex, '#000000', 0.68)); st.setProperty('--wall-c', mix(hex, '#000000', 0.86)); }
        }
        if (typeof prev === 'function') {
            window.mbcApplyThemeColor = function (hex, skipSave) { var r = prev.apply(this, arguments); paint(hex); return r; };
            paint(window.__mbcCurrentThemeColor || '#C2266E');
        }
    })();
