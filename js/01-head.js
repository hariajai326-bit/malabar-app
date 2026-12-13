        (function() {
            var THEME_KEY = 'mbcThemeColor';
            var DEFAULT_THEME = '#C2266E';

            function hexToRgb(hex) {
                hex = hex.replace('#', '');
                if (hex.length === 3) hex = hex.split('').map(function (c) { return c + c; }).join('');
                var num = parseInt(hex, 16);
                return { r: (num >> 16) & 255, g: (num >> 8) & 255, b: num & 255 };
            }
            function rgbToHex(r, g, b) {
                function clamp(v) { return Math.max(0, Math.min(255, Math.round(v))); }
                return '#' + [r, g, b].map(function (v) { return clamp(v).toString(16).padStart(2, '0'); }).join('');
            }
            function mixHex(hex, targetHex, ratio) {
                var c1 = hexToRgb(hex), c2 = hexToRgb(targetHex);
                return rgbToHex(
                    c1.r + (c2.r - c1.r) * ratio,
                    c1.g + (c2.g - c1.g) * ratio,
                    c1.b + (c2.b - c1.b) * ratio
                );
            }

            window.mbcApplyThemeColor = function (hex, skipSave) {
                var root = document.documentElement.style;
                var rgb = hexToRgb(hex);
                root.setProperty('--gold', hex);
                root.setProperty('--gold-rgb', rgb.r + ', ' + rgb.g + ', ' + rgb.b);
                root.setProperty('--gold-dark', mixHex(hex, '#000000', 0.28));
                root.setProperty('--logo-bg', mixHex(hex, '#000000', 0.40));
                root.setProperty('--topbar-bg', hex);
                root.setProperty('--sidebar-active-border', hex);
                root.setProperty('--sidebar-bg', mixHex(hex, '#0a0620', 0.72));
                root.setProperty('--sidebar-hover', mixHex(hex, '#000000', 0.82));
                root.setProperty('--login-dark1', mixHex(hex, '#000000', 0.85));
                root.setProperty('--login-dark2', mixHex(hex, '#000000', 0.55));
                root.setProperty('--chat-bg', mixHex(hex, '#ffffff', 0.92));
                root.setProperty('--chat-panel', mixHex(hex, '#ffffff', 0.84));
                root.setProperty('--chat-hover', mixHex(hex, '#ffffff', 0.76));
                root.setProperty('--chat-bubble', mixHex(hex, '#ffffff', 0.76));
                root.setProperty('--chat-border', mixHex(hex, '#ffffff', 0.66));
                if (!skipSave) { try { localStorage.setItem(THEME_KEY, hex); } catch (e) {} }
                window.__mbcCurrentThemeColor = hex;
            };

            var saved = null;
            try { saved = localStorage.getItem(THEME_KEY); } catch (e) {}
            window.mbcApplyThemeColor(saved || DEFAULT_THEME, true);
        })();
