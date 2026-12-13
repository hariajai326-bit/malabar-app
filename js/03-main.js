        /* Malabar Tag Suite Barcode Printing — share barcode rows */
        // ==============================
        //  GO TO GENERATE REQUESTS  (opens MANAK eBIS login in Google Chrome)
        // ==============================
        const MANAK_LOGIN_URL = 'https://huid.manakonline.in/MANAK/eBISLogin';
        function goToGenerateRequests() {
            const ua = navigator.userAgent || '';
            const isAndroid = /Android/i.test(ua);
            const isIOS = /iPhone|iPad|iPod/i.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
            const isChrome = /Chrome|CriOS/i.test(ua) && !/Edg|EdgA|EdgiOS|OPR|OPiOS|SamsungBrowser|Firefox|FxiOS|UCBrowser/i.test(ua);
            const rest = MANAK_LOGIN_URL.replace(/^https:\/\//, '');

            if (isAndroid) {
                // Android: hand the link to the Chrome app (falls back to the normal link if Chrome is not installed)
                window.location.href = 'intent://' + rest + '#Intent;scheme=https;package=com.android.chrome;S.browser_fallback_url=' + encodeURIComponent(MANAK_LOGIN_URL) + ';end';
                return;
            }
            if (isIOS) {
                if (isChrome) { window.open(MANAK_LOGIN_URL, '_blank'); return; }
                // iOS: open in the Chrome app; if it is not installed the page stays visible, so use the normal link
                window.location.href = 'googlechromes://' + rest;
                setTimeout(() => { if (!document.hidden) window.open(MANAK_LOGIN_URL, '_blank'); }, 1500);
                return;
            }
            // Desktop: a web page cannot launch a different browser, so only open it when this already is Chrome
            if (isChrome) { window.open(MANAK_LOGIN_URL, '_blank', 'noopener'); return; }
            try { navigator.clipboard.writeText(MANAK_LOGIN_URL); } catch (e) {}
            toast('Please use Google Chrome for this page. Link copied - paste it in Chrome.', 'error');
        }
        // ==============================
        //  TOAST
        // ==============================
        let toastTimerGlobal;
        function toast(msg, type = '') {
            if (window.islandToast) { window.islandToast(msg, type); return; }   /* shown inside the Dynamic Island */
            const el = document.getElementById('toast'); if (!el) return;       /* fallback if the island is missing */
            const icons = { success: '✓', error: '✕', gold: '★', '': 'ℹ' };
            document.getElementById('toast-icon').textContent = icons[type] || 'ℹ';
            document.getElementById('toast-msg').textContent = msg;
            el.className = 'toast show' + (type ? ' ' + type : '');
            clearTimeout(toastTimerGlobal);
            toastTimerGlobal = setTimeout(() => el.classList.remove('show'), 3000);
        }

        // ==============================
        //  LOGIN RING CLOCK  (hour · minute · second · AM/PM · day · date · month · year — every ring progresses)
        // ==============================
        (function () {
            const wrap = document.getElementById('neonClock'); if (!wrap) return;
            const R = 44, C = 2 * Math.PI * R;
            const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
            const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
            const CFG = [
                { key: 'hour',   label: 'HOURS',   color: '#ff2f6e' },
                { key: 'minute', label: 'MINUTES', color: '#ffd60a' },
                { key: 'second', label: 'SECONDS', color: '#2ee66b' },
                { key: 'ampm',   label: 'AM / PM', color: '#4cc9f0' },
                { key: 'day',    label: 'DAY',     color: '#b26bff', cls: 'long' },
                { key: 'date',   label: 'DATE',    color: '#ff8a1f' },
                { key: 'month',  label: 'MONTH',   color: '#3d8bff', cls: 'long' },
                { key: 'year',   label: 'YEAR',    color: '#00f5d4' }
            ];
            wrap.innerHTML = CFG.map(c =>
                `<div class="nc" data-key="${c.key}" style="--c:${c.color}">` +
                `<svg viewBox="0 0 100 100"><circle class="nc-track" cx="50" cy="50" r="${R}"/><circle class="nc-arc" cx="50" cy="50" r="${R}" stroke-dasharray="${C}" stroke-dashoffset="${C}"/></svg>` +
                `<div class="nc-dot"></div>` +
                `<div class="nc-center"><div class="nc-val ${c.cls || ''}">--</div><div class="nc-label">${c.label}</div></div></div>`
            ).join('');

            const els = {};
            CFG.forEach(c => {
                const root = wrap.querySelector(`[data-key="${c.key}"]`);
                els[c.key] = { root, val: root.querySelector('.nc-val'), arc: root.querySelector('.nc-arc'), dot: root.querySelector('.nc-dot'), txt: null, off: null };
            });
            const pad = n => String(n).padStart(2, '0');
            /* text and ring are updated separately: the ring is redrawn every animation frame from the exact time (smooth, always in sync with the dot) */
            function set(key, text, frac) {
                const e = els[key];
                if (e.txt !== text) { e.val.textContent = text; e.txt = text; }
                frac = Math.min(1, Math.max(0, frac));
                const off = (C * (1 - frac)).toFixed(2);
                if (e.off === off) return;                           /* nothing visible changed */
                e.off = off;
                e.arc.style.strokeDashoffset = off;
                const a = frac * 2 * Math.PI;
                e.dot.style.left = (50 + R * Math.sin(a)).toFixed(2) + '%';
                e.dot.style.top = (50 - R * Math.cos(a)).toFixed(2) + '%';
            }
            const overlay = document.getElementById('loginOverlay');
            function tick() {
                if (overlay && overlay.style.display === 'none') return;   /* login finished -> no work */
                const n = new Date();
                const y = n.getFullYear(), mo = n.getMonth(), dt = n.getDate(), h24 = n.getHours(), mi = n.getMinutes();
                const h12 = h24 % 12 === 0 ? 12 : h24 % 12;
                const sec = n.getSeconds() + n.getMilliseconds() / 1000;          /* 0 – 60 with milliseconds */
                const minF = mi + sec / 60;                                        /* minutes into the hour */
                const dayF = (h24 * 3600 + mi * 60 + sec) / 86400;                 /* 0 – 1 through today */
                const daysInMonth = new Date(y, mo + 1, 0).getDate();
                const dayOfYear = Math.round((new Date(y, mo, dt) - new Date(y, 0, 1)) / 864e5);   /* 0-based */
                const daysInYear = Math.round((new Date(y + 1, 0, 1) - new Date(y, 0, 1)) / 864e5);
                const monthF = (dt - 1 + dayF) / daysInMonth;                      /* 0 – 1 through this month */
                set('hour', pad(h12), ((h24 % 12) + minF / 60) / 12);
                set('minute', pad(mi), minF / 60);
                set('second', pad(n.getSeconds()), sec / 60);
                set('ampm', h24 >= 12 ? 'PM' : 'AM', ((h24 % 12) * 60 + minF) / 720);   /* progress through this AM/PM half of the day */
                set('day', DAYS[n.getDay()], (n.getDay() + dayF) / 7);
                set('date', pad(dt), monthF);
                set('month', MONTHS[mo], (mo + monthF) / 12);
                set('year', String(y), (dayOfYear + dayF) / daysInYear);
            }
            (function loop() { tick(); requestAnimationFrame(loop); })();
            document.addEventListener('visibilitychange', tick);
        })();

        function setupSceneExtras(scene, period) {
            let starsEl = scene.querySelector('.stars'); if (!starsEl) { starsEl = document.createElement('div'); starsEl.className = 'stars'; scene.appendChild(starsEl); }
            starsEl.innerHTML = '';
            if (period === 'night') { for (let i = 0; i < 90; i++) { const s = document.createElement('div'); s.className = 'star'; s.style.left = Math.random() * 100 + '%'; s.style.top = Math.random() * 70 + '%'; s.style.animationDelay = (Math.random() * 2.4) + 's'; starsEl.appendChild(s); } }
            else if (period === 'evening') { for (let i = 0; i < 35; i++) { const s = document.createElement('div'); s.className = 'star'; s.style.left = Math.random() * 100 + '%'; s.style.top = Math.random() * 50 + '%'; s.style.opacity = '0.6'; s.style.animationDelay = (Math.random() * 2.4) + 's'; starsEl.appendChild(s); } }
            let snowEl = scene.querySelector('.snow'); if (!snowEl) { snowEl = document.createElement('div'); snowEl.className = 'snow'; scene.appendChild(snowEl); }
            snowEl.innerHTML = '';
            const oldRain = scene.querySelector('.rain'); if (oldRain) oldRain.remove();
            if (period === 'night' || period === 'evening') {
                const area = Math.max(window.innerWidth, 320) * Math.max(window.innerHeight, 320);
                const count = Math.max(120, Math.min(320, Math.round(area / 7000)));   /* scales with screen size */
                const frag = document.createDocumentFragment();
                for (let i = 0; i < count; i++) {
                    const f = document.createElement('div'); f.className = 'snowflake';
                    const size = 3 + Math.random() * 7;
                    const dur = 7 + Math.random() * 9;
                    f.style.left = (Math.random() * 100) + '%';                       /* spread across the full width */
                    f.style.width = f.style.height = size + 'px';
                    f.style.opacity = (0.5 + Math.random() * 0.5).toFixed(2);
                    f.style.setProperty('--sway', (10 + Math.random() * 30) + 'px');
                    f.style.animationDuration = dur + 's';
                    f.style.animationDelay = (-Math.random() * dur) + 's';           /* negative = already falling, full screen covered instantly */
                    frag.appendChild(f);
                }
                snowEl.appendChild(frag);
            }
        }

        function updateGreetingScene() {
            const scene = document.getElementById('greetingScene'), text = document.getElementById('greetingText'); if (!scene || !text) return;
            const hour = new Date().getHours();
            let period, greeting;
            if (hour >= 5 && hour < 12) { period = 'morning'; greeting = 'Hey Good Morning Dear User'; }
            else if (hour >= 12 && hour < 17) { period = 'afternoon'; greeting = 'Hey Good Afternoon Dear User'; }
            else if (hour >= 17 && hour < 20) { period = 'evening'; greeting = 'Hey Good Evening Dear User'; }
            else { period = 'night'; greeting = 'Hey Good Night Dear User'; }
            if (scene.dataset.period !== period) {
                scene.classList.remove('morning', 'afternoon', 'evening', 'night'); scene.classList.add(period);
                scene.dataset.period = period; text.textContent = greeting; setupSceneExtras(scene, period);
            }
        }
        updateGreetingScene(); setInterval(updateGreetingScene, 60000);



        // ==============================
        //  TOP BAR COLOR THEME — 120 COLORS
        // ==============================
        const THEME_COLORS = [
            '#C2266E', '#A6316E', '#7D2350', '#8C1B50', '#D81B60', '#EC407A', '#F06292', '#AD1457', '#880E4F', '#9C27B0',
            '#7B1FA2', '#6A0DAD', '#512DA8', '#3949AB', '#303F9F', '#283593', '#4527A0', '#311B92', '#4A148C', '#6A1B9A',
            '#1565C0', '#0D47A1', '#1976D2', '#1E88E5', '#0277BD', '#0288D1', '#039BE5', '#03A9F4', '#29B6F6', '#4FC3F7',
            '#006064', '#00838F', '#00897B', '#00796B', '#00A896', '#009688', '#00BCD4', '#26C6DA', '#4DD0E1', '#80DEEA',
            '#2E7D32', '#1B5E20', '#388E3C', '#43A047', '#558B2F', '#689F38', '#827717', '#9E9D24', '#AFB42B', '#C0CA33',
            '#F9A825', '#F57F17', '#FF8F00', '#EF6C00', '#E65100', '#D84315', '#BF360C', '#FF6D00', '#FF9100', '#FFAB00',
            '#B71C1C', '#C62828', '#D32F2F', '#E53935', '#EF5350', '#F44336', '#E57373', '#EF9A9A', '#FFCDD2', '#FFEBEE',
            '#37474F', '#263238', '#455A64', '#5D4037', '#4E342E', '#3E2723', '#212121', '#424242', '#616161', '#757575',
            '#000000', '#1A1A2E', '#2C3E50', '#34495E', '#0F172A', '#1A1A1A', '#2D2D2D', '#333333', '#4A4A4A', '#5C5C5C',
            '#00695C', '#004D40', '#00C853', '#64DD17', '#AEEA00', '#FFD600', '#FFAB00', '#FF6D00', '#DD2C00', '#6200EA',
            '#B71C1C', '#D81B60', '#8E24AA', '#5E35B1', '#3949AB', '#1E88E5', '#00838F', '#00897B', '#43A047', '#7CB342',
            '#FF4081', '#E040FB', '#7C4DFF', '#536DFE', '#448AFF', '#40C4FF', '#18FFFF', '#64FFDA', '#69F0AE', '#B2FF59'
        ];

        function renderThemeSwatches() {
            const grid = document.getElementById('themeSwatchGrid');
            if (!grid) return;
            const current = (window.__mbcCurrentThemeColor || '#C2266E').toLowerCase();
            grid.innerHTML = THEME_COLORS.map(c => `<div class="theme-swatch${c.toLowerCase() === current ? ' active' : ''}" style="background:${c};" data-color="${c}" title="${c}"></div>`).join('');
            grid.querySelectorAll('.theme-swatch').forEach(sw => {
                sw.addEventListener('click', () => {
                    const color = sw.getAttribute('data-color');
                    window.mbcApplyThemeColor(color);
                    const customInput = document.getElementById('themeCustomColor');
                    if (customInput) customInput.value = color;
                    renderThemeSwatches();
                });
            });
        }

        // ==============================
        //  DOM READY
        // ==============================
        document.addEventListener('DOMContentLoaded', function() {
            // TOP BAR COLOR THEME
            const themeSettingsBtn = document.getElementById('themeSettingsBtn');
            const themeSettingsModal = document.getElementById('themeSettingsModal');
            const themeSettingsCloseBtn = document.getElementById('themeSettingsCloseBtn');
            const themeCustomColor = document.getElementById('themeCustomColor');
            const themeResetBtn = document.getElementById('themeResetBtn');
            renderThemeSwatches();
            themeCustomColor.value = window.__mbcCurrentThemeColor || '#C2266E';
            themeSettingsBtn.addEventListener('click', e => { e.preventDefault(); renderThemeSwatches(); themeCustomColor.value = window.__mbcCurrentThemeColor || '#C2266E'; themeSettingsModal.style.display = 'flex'; });
            themeSettingsCloseBtn.addEventListener('click', () => themeSettingsModal.style.display = 'none');
            themeSettingsModal.addEventListener('click', e => { if (e.target === themeSettingsModal) themeSettingsModal.style.display = 'none'; });
            themeCustomColor.addEventListener('input', e => { window.mbcApplyThemeColor(e.target.value); renderThemeSwatches(); });
            themeResetBtn.addEventListener('click', () => { window.mbcApplyThemeColor('#C2266E'); themeCustomColor.value = '#C2266E'; renderThemeSwatches(); toast('Top bar color reset to default.', 'success'); });


            (function() {
                const sb = document.getElementById('mainSidebar');
                function syncSidebarOffset() { if (sb) document.documentElement.style.setProperty('--sidebar-total-h', sb.offsetHeight + 'px'); }
                if (window.ResizeObserver) { new ResizeObserver(syncSidebarOffset).observe(sb); }
                window.addEventListener('resize', syncSidebarOffset);
                window.addEventListener('load', syncSidebarOffset);
                syncSidebarOffset();
            })();

            document.querySelectorAll('.sidebar-menu > li > a[data-tab]').forEach(link => {
                link.addEventListener('click', function(e) { e.preventDefault(); const tab = this.getAttribute('data-tab'); if (tab) switchTab(tab); });
            });

            if (document.getElementById('appWrapper').style.display !== 'none') {
                switchTab('manual'); renderManualTables(); updateManualStats(); renderFieldList(); updateBellBadge(); attachManualFormValidation();
            }

            document.getElementById('bellBtn').addEventListener('click', e => { e.preventDefault(); e.stopPropagation(); openBellModal(); });
            document.getElementById('closeBellModalBtn').addEventListener('click', closeBellModal);
            document.getElementById('bellModal').addEventListener('click', e => { if (e.target === this) closeBellModal(); });
            document.addEventListener('keydown', e => { if (e.key === 'Escape') closeBellModal(); });

            document.getElementById('logoutBtn').addEventListener('click', e => {
                e.preventDefault();
                if (confirm('Are you sure you want to logout?')) {
                    localStorage.removeItem('rkr_auth'); localStorage.removeItem('rkr_user');
                    location.reload();
                }
            });
        });

        // ==============================
        //  BELL MODAL
        // ==============================
        function openBellModal() { document.getElementById('bellModal').style.display = 'flex'; updateBellModalContent(); }
        function closeBellModal() { document.getElementById('bellModal').style.display = 'none'; }
        function updateBellBadge() { document.getElementById('bellBadge').textContent = manualRecords ? manualRecords.length : 0; }

        function updateBellModalContent() {
            const data = manualRecords || []; const counts = countBarcodeTypes(data); const total = data.length;
            const body = document.getElementById('bellModalBody');
            body.innerHTML = `<div class="pending-total"><span class="number">${total}</span><span class="label"> Barcode(s) Pending</span></div>
                <div class="detail-row"><span class="detail-label">RB</span><span class="detail-value" style="color:#2c6b9e;">${counts.rb}</span></div>
                <div class="detail-row"><span class="detail-label">ARB</span><span class="detail-value" style="color:#1d7a4a;">${counts.arb}</span></div>
                <div class="detail-row"><span class="detail-label">LO</span><span class="detail-value" style="color:#b85b1a;">${counts.lo}</span></div>
                <div class="detail-row"><span class="detail-label">CO</span><span class="detail-value" style="color:#7d3c8e;">${counts.co}</span></div>
                <div class="detail-row"><span class="detail-label">SO</span><span class="detail-value" style="color:#e67e22;">${counts.so}</span></div>
                <div class="detail-row"><span class="detail-label">CD</span><span class="detail-value" style="color:#c0392b;">${counts.cd}</span></div>
                <div class="detail-row"><span class="detail-label">ESO</span><span class="detail-value" style="color:#16a085;">${counts.eso}</span></div>
                <div class="detail-row" style="border-bottom:none;"><span class="detail-label">Other</span><span class="detail-value" style="color:#888;">${counts.other}</span></div>
                <div class="modal-actions">
                    <button class="btn-30 btn-30-primary" onclick="generateFromManual(); closeBellModal();">Generate All</button>
                    <button class="btn-30 btn-30-outline" onclick="switchTab('labels'); closeBellModal();">View Labels</button>
                </div>`;
        }

        // ==============================
        //  BARCODE TYPE
        // ==============================
        function getBarcodeType(code, sorb) {
            if (code) {
                const u = code.toUpperCase().trim();
                if (u.startsWith('ESO')) return 'eso'; if (u.startsWith('ARB')) return 'arb';
                if (u.startsWith('RB')) return 'rb'; if (u.startsWith('LO')) return 'lo';
                if (u.startsWith('CD')) return 'cd'; if (u.startsWith('CO')) return 'co';
                if (u.startsWith('SO')) return 'so'; if (u.startsWith('BG')) return 'bg';
                if (u.startsWith('CH')) return 'ch'; if (u.startsWith('PN')) return 'pn';
                if (u.startsWith('ER')) return 'er';
                if (u.includes('ESO')) return 'eso'; if (u.includes('ARB')) return 'arb';
                if (u.includes('RB')) return 'rb'; if (u.includes('LO')) return 'lo';
                if (u.includes('CD')) return 'cd'; if (u.includes('CO')) return 'co';
                if (u.includes('SO')) return 'so'; if (u.includes('BG')) return 'bg';
                if (u.includes('CH')) return 'ch'; if (u.includes('PN')) return 'pn'; if (u.includes('ER')) return 'er';
            }
            if (sorb) {
                const u = sorb.toUpperCase().trim();
                if (u.includes('ESO')) return 'eso'; if (u.includes('ARB')) return 'arb';
                if (u.includes('RB')) return 'rb'; if (u.includes('LO')) return 'lo';
                if (u.includes('CD')) return 'cd'; if (u.includes('CO')) return 'co'; if (u.includes('SO')) return 'so';
                if (u.includes('BG')) return 'bg'; if (u.includes('CH')) return 'ch'; if (u.includes('PN')) return 'pn'; if (u.includes('ER')) return 'er';
            }
            return 'other';
        }

        function countBarcodeTypes(data) {
            const counts = { rb: 0, arb: 0, lo: 0, co: 0, so: 0, cd: 0, eso: 0, bg: 0, ch: 0, pn: 0, er: 0, other: 0 };
            data.forEach(rec => { const t = getBarcodeType(rec.code, rec.sorb); if (counts[t] !== undefined) counts[t]++; else counts.other++; });
            return counts;
        }

        // ==============================
        //  MANUAL ENTRY
        // ==============================
        let manualRecords = [], selectedManualIdx = -1;

        function attachManualFormValidation() {
            const fields = ['f-code', 'f-dno', 'f-sorb', 'f-tagid', 'f-gwt', 'f-lwt'];
            const addBtn = document.getElementById('addManualBtn'), updateBtn = document.getElementById('updateManualBtn');
            function validateForm() {
                const code = document.getElementById('f-code').value.trim(), dno = document.getElementById('f-dno').value.trim();
                const sorb = document.getElementById('f-sorb').value.trim(), tagid = document.getElementById('f-tagid').value.trim();
                const gwt = document.getElementById('f-gwt').value.trim(), lwt = document.getElementById('f-lwt').value.trim();
                const allFilled = code && dno && sorb && tagid && gwt && lwt;
                addBtn.disabled = !allFilled; updateBtn.disabled = !(allFilled && selectedManualIdx >= 0);
            }
            fields.forEach(id => { const el = document.getElementById(id); if (el) { el.addEventListener('input', validateForm); el.addEventListener('change', validateForm); } });
            window._manualFormValidate = validateForm; validateForm();
        }

        function getManualFormData() {
            return { code: document.getElementById('f-code').value.trim(), dno: document.getElementById('f-dno').value.trim(),
                sorb: document.getElementById('f-sorb').value.trim(), tagid: document.getElementById('f-tagid').value.trim(),
                gwt: document.getElementById('f-gwt').value.trim(), lwt: document.getElementById('f-lwt').value.trim() };
        }

        function clearManualForm() {
            ['f-code','f-dno','f-sorb','f-tagid','f-gwt','f-lwt'].forEach(id => document.getElementById(id).value = '');
            selectedManualIdx = -1;
            document.querySelectorAll('#manual-records-body tr').forEach(r => r.classList.remove('active-row'));
            if (window._manualFormValidate) window._manualFormValidate();
        }

        function getDuplicates(record, excludeIndex = -1) {
            const dups = [];
            const code = record.code ? record.code.trim() : '', tagid = record.tagid ? record.tagid.trim() : '';
            if (code && manualRecords.find((r, i) => i !== excludeIndex && r.code && r.code.trim().toLowerCase() === code.toLowerCase())) dups.push({ field: 'Code', value: code });
            if (tagid && manualRecords.find((r, i) => i !== excludeIndex && r.tagid && r.tagid.trim().toLowerCase() === tagid.toLowerCase())) dups.push({ field: 'TagId', value: tagid });
            return dups;
        }

        function getBatchDuplicates(records) {
            const dups = [], codes = new Map(), tags = new Map();
            records.forEach((rec, idx) => {
                const code = rec.code ? rec.code.trim() : '', tagid = rec.tagid ? rec.tagid.trim() : '';
                if (code) { const l = code.toLowerCase(); if (codes.has(l)) { dups.push({ idx, field: 'Code', value: code }); const f = codes.get(l); if (!dups.some(d => d.idx === f && d.field === 'Code')) dups.push({ idx: f, field: 'Code', value: code }); } else codes.set(l, idx); }
                if (tagid) { const l = tagid.toLowerCase(); if (tags.has(l)) { dups.push({ idx, field: 'TagId', value: tagid }); const f = tags.get(l); if (!dups.some(d => d.idx === f && d.field === 'TagId')) dups.push({ idx: f, field: 'TagId', value: tagid }); } else tags.set(l, idx); }
            });
            const uniq = []; const seen = new Set();
            dups.forEach(d => { const k = `${d.idx}-${d.field}`; if (!seen.has(k)) { seen.add(k); uniq.push(d); } });
            return uniq;
        }

        function updateManualStats() {
            document.getElementById('manual-record-count-header').textContent = manualRecords.length;
            document.getElementById('manualStatsCount').textContent = manualRecords.length;
            let tg = 0, tl = 0;
            manualRecords.forEach(r => { const g = parseFloat(r.gwt), l = parseFloat(r.lwt); if (!isNaN(g)) tg += g; if (!isNaN(l)) tl += l; });
            document.getElementById('manualStatsGwt').textContent = tg.toFixed(3);
            document.getElementById('manualStatsLwt').textContent = tl.toFixed(3);
            const c = countBarcodeTypes(manualRecords);
            ['RB','ARB','LO','CO','SO','ESO','CD','BG','CH','PN','ER','Other'].forEach(k => {
                const el = document.getElementById('manualStats' + k); if (el) el.textContent = c[k.toLowerCase()] !== undefined ? c[k.toLowerCase()] : 0;
            });
            updateBellBadge();
        }

        function addManualRecord() {
            const r = getManualFormData();
            if (!r.code || !r.dno || !r.sorb || !r.tagid || !r.gwt || !r.lwt) { toast('All 6 fields are required!', 'error'); return; }
            const dups = getDuplicates(r, -1);
            if (dups.length) { toast('Duplicate: ' + dups.map(d => `${d.field} '${d.value}'`).join(', '), 'error'); return; }
            manualRecords.push(r); renderManualTables(); updateManualStats(); clearManualForm();
            toast('Record added', 'success');
            if (document.getElementById('panel-searchgenerate').classList.contains('active')) performSearchGenerate();
        }

        function updateManualRecord() {
            if (selectedManualIdx < 0) { toast('Select a record first', 'error'); return; }
            const r = getManualFormData();
            if (!r.code || !r.dno || !r.sorb || !r.tagid || !r.gwt || !r.lwt) { toast('All 6 fields are required!', 'error'); return; }
            const dups = getDuplicates(r, selectedManualIdx);
            if (dups.length) { toast('Duplicate: ' + dups.map(d => `${d.field} '${d.value}'`).join(', '), 'error'); return; }
            manualRecords[selectedManualIdx] = r; renderManualTables(); updateManualStats(); clearManualForm();
            toast('Record updated', 'success');
            if (document.getElementById('panel-searchgenerate').classList.contains('active')) performSearchGenerate();
        }

        function selectManualRecord(i) {
            selectedManualIdx = i; const r = manualRecords[i];
            document.getElementById('f-code').value = r.code; document.getElementById('f-dno').value = r.dno || '';
            document.getElementById('f-sorb').value = r.sorb || ''; document.getElementById('f-tagid').value = r.tagid || '';
            document.getElementById('f-gwt').value = r.gwt || ''; document.getElementById('f-lwt').value = r.lwt || '';
            document.querySelectorAll('#manual-records-body tr').forEach(r => r.classList.remove('active-row'));
            const row = document.getElementById('row-manual-' + i); if (row) row.classList.add('active-row');
            if (window._manualFormValidate) window._manualFormValidate();
        }

        function deleteManualRecord(i) {
            manualRecords.splice(i, 1);
            if (selectedManualIdx === i) { selectedManualIdx = -1; clearManualForm(); }
            else if (selectedManualIdx > i) selectedManualIdx--;
            renderManualTables(); updateManualStats(); toast('Record deleted');
            if (document.getElementById('panel-searchgenerate').classList.contains('active')) performSearchGenerate();
        }

        function deleteSelectedManual() {
            const checks = [...document.querySelectorAll('.row-check-manual:checked')].map(c => parseInt(c.dataset.idx)).sort((a, b) => b - a);
            if (!checks.length) { toast('Nothing selected', 'error'); return; }
            checks.forEach(i => manualRecords.splice(i, 1));
            selectedManualIdx = -1; clearManualForm(); renderManualTables(); updateManualStats();
            toast('Deleted ' + checks.length + ' record(s)', 'success');
            if (document.getElementById('panel-searchgenerate').classList.contains('active')) performSearchGenerate();
        }

        function clearAllManual() {
            if (!manualRecords.length) { toast('No records to clear', 'error'); return; }
            if (!confirm('Delete ALL manual records?')) return;
            manualRecords = []; selectedManualIdx = -1; clearManualForm(); renderManualTables(); updateManualStats(); toast('All records cleared');
            if (document.getElementById('panel-searchgenerate').classList.contains('active')) performSearchGenerate();
        }

        function selectAllManual() { const chks = document.querySelectorAll('.row-check-manual'); const all = [...chks].every(c => c.checked); chks.forEach(c => c.checked = !all); }
        function toggleAllManual(master) { document.querySelectorAll('.row-check-manual').forEach(c => c.checked = master.checked); }

        function renderManualTables() {
            const tbody = document.getElementById('manual-records-body');
            if (!manualRecords.length) { tbody.innerHTML = '<tr><td colspan="9" class="empty-row">No records yet. Add one above.</td></tr>'; return; }
            tbody.innerHTML = manualRecords.map((r, i) => {
                const type = getBarcodeType(r.code, r.sorb);
                return `<tr id="row-manual-${i}" onclick="selectManualRecord(${i})" ${i === selectedManualIdx ? 'class="active-row"' : ''}>
                    <td><input type="checkbox" class="row-check-manual" data-idx="${i}" onclick="event.stopPropagation()" /></td>
                    <td><strong>${r.code}</strong></td><td>${r.dno || '—'}</td>
                    <td style="font-size:9px;word-break:break-all;">${r.sorb || '—'}</td>
                    <td style="font-size:9px;word-break:break-all;">${r.tagid || '—'}</td>
                    <td>${r.gwt || '—'}</td><td>${r.lwt || '—'}</td>
                    <td><span class="badge-custom ${type}">${type.toUpperCase()}</span></td>
                    <td><button class="btn-30 btn-30-danger btn-30-sm" onclick="event.stopPropagation();deleteManualRecord(${i})"><i class="fa fa-trash"></i></button></td>
                </tr>`;
            }).join('');
            if (window._manualFormValidate) window._manualFormValidate();
        }

        function generateFromManual() {
            if (!manualRecords.length) { toast('No records to generate', 'error'); return; }
            generateLabels(manualRecords, true); updateLabelTypeStats(manualRecords);
            toast('Labels generated from ' + manualRecords.length + ' records', 'success');
            switchTab('labels'); closeBellModal();
        }

        // ==============================
        //  UPLOAD
        // ==============================
        let importedData = [];
        function updateUploadStats() {}
        function updateUploadSummary(data) {
            let tg = 0, tl = 0; const uniqueDnos = new Set();
            data.forEach(row => { const g = parseFloat(String(row.gwt || '0').replace(/,/g, '')); const l = parseFloat(String(row.lwt || '0').replace(/,/g, '')); if (!isNaN(g)) tg += g; if (!isNaN(l)) tl += l; if (row.dno) uniqueDnos.add(String(row.dno).trim()); });
            document.getElementById('summaryCount').textContent = data.length;
            document.getElementById('summaryGwt').textContent = tg.toFixed(3);
            document.getElementById('summaryLwt').textContent = tl.toFixed(3);
            document.getElementById('summaryDesigns').textContent = uniqueDnos.size;
            const c = countBarcodeTypes(data);
            ['RB','ARB','LO','CO','SO','ESO','CD'].forEach(k => document.getElementById('summary' + k).textContent = c[k.toLowerCase()]);
        }

        function findColumn(row, names) {
            if (!row || typeof row !== 'object') return '';
            for (let name of names) { if (row[name] !== undefined && row[name] !== null) return String(row[name]).trim(); for (let key in row) { if (key.toLowerCase() === name.toLowerCase()) return String(row[key]).trim(); } }
            for (let key in row) { const kl = key.toLowerCase(); for (let name of names) { const nl = name.toLowerCase(); if (kl.includes(nl) || nl.includes(kl)) return String(row[key]).trim(); } }
            return '';
        }

        function handleExcel(input) {
            const file = input.files[0]; if (!file) return;
            const reader = new FileReader();
            reader.onload = event => {
                try {
                    const workbook = XLSX.read(new Uint8Array(event.target.result), { type: 'array' });
                    const ws = workbook.Sheets[workbook.SheetNames[0]];
                    const jsonData = XLSX.utils.sheet_to_json(ws);
                    if (jsonData.length > 0) showExcelPreview(jsonData); else alert('No data found in Excel file.');
                } catch (err) { alert('❌ Error parsing Excel file.'); console.error(err); }
            };
            reader.readAsArrayBuffer(file); input.value = '';
        }

        function showExcelPreview(rows) {
            importedData = rows.map(r => ({
                code: findColumn(r, ['Code','CODE','code','Item Code','Product Code']),
                dno: findColumn(r, ['DNo','DNO','dno','D No','D-No','Document No']),
                sorb: findColumn(r, ['SoRb','SORB','sorb','So Rb','SO-RB']),
                tagid: findColumn(r, ['TagId','TAGID','tagid','Tag ID','Tag-ID','Tag']),
                gwt: findColumn(r, ['Gwt','GWT','gwt','Gross Wt','Gross Weight','G.Wt']),
                lwt: findColumn(r, ['Lwt','LWT','lwt','Net Wt','Net Weight','L.Wt'])
            })).filter(r => r.code);
            document.getElementById('excel-empty').style.display = 'none';
            document.getElementById('excel-preview-wrap').style.display = 'block';
            updateUploadSummary(importedData);
            const tbody = document.getElementById('excel-preview-body');
            tbody.innerHTML = importedData.map((r, i) => `<tr><td>${i + 1}</td><td><strong>${r.code || '—'}</strong></td><td>${r.dno || '—'}</td><td style="font-size:9px;word-break:break-all;">${r.sorb || '—'}</td><td style="font-size:9px;word-break:break-all;">${r.tagid || '—'}</td><td>${r.gwt || '—'}</td><td>${r.lwt || '—'}</td></tr>`).join('');
        }

        function confirmImport() {
            if (!importedData.length) { alert('No data to import.'); return; }
            const dups = getBatchDuplicates(importedData);
            if (dups.length) { const c = dups.filter(d => d.field === 'Code').map(d => d.value); const t = dups.filter(d => d.field === 'TagId').map(d => d.value); let m = 'Duplicate(s): '; if (c.length) m += `Code: ${[...new Set(c)].join(', ')}; `; if (t.length) m += `TagId: ${[...new Set(t)].join(', ')}`; toast(m, 'error'); return; }
            manualRecords = [...manualRecords, ...importedData]; importedData = [];
            renderManualTables(); updateManualStats();
            document.getElementById('excel-preview-wrap').style.display = 'none';
            document.getElementById('excel-empty').style.display = 'block';
            updateUploadSummary([]);
            toast('Imported ' + manualRecords.length + ' records', 'success');
            switchTab('manual');
            if (document.getElementById('panel-searchgenerate').classList.contains('active')) performSearchGenerate();
        }

        function cancelImport() { importedData = []; document.getElementById('excel-preview-wrap').style.display = 'none'; document.getElementById('excel-empty').style.display = 'block'; updateUploadSummary([]); toast('Import cancelled'); }
        function dragOver(e) { e.preventDefault(); document.getElementById('upload-zone').classList.add('drag-over'); }
        function dragLeave(e) { document.getElementById('upload-zone').classList.remove('drag-over'); }
        function dropFile(e) { e.preventDefault(); dragLeave(e); const file = e.dataTransfer.files[0]; if (!file) return; const input = document.getElementById('excel-file'); const dt = new DataTransfer(); dt.items.add(file); input.files = dt.files; handleExcel(input); }

        function downloadTemplate() {
            const csv = 'Code,DNo,SoRb,TagId,Gwt,Lwt\nRB001,D-001,1304RB2600455-012,TAG001,12.500,1.200\n';
            const a = document.createElement('a');
            a.href = 'data:text/csv;charset=utf-8,' + encodeURIComponent(csv);
            a.download = 'jewellery_label_template.csv'; a.click();
            toast('Template downloaded', 'success');
        }

        // ==============================
        //  BULK PASTE
        // ==============================
        let pastedData = [];

        function parsePasteData() {
            const raw = document.getElementById('pasteData').value;
            if (!raw.trim()) { toast('Please paste data first', 'error'); return; }
            const lines = raw.split('\n').filter(l => l.trim() !== '');
            if (!lines.length) { toast('No data lines', 'error'); return; }
            let delimiter = '\t'; if (lines[0].includes(',')) delimiter = ',';
            let startIdx = 0; const firstLine = lines[0].toLowerCase();
            if (firstLine.includes('code') || firstLine.includes('dno') || firstLine.includes('sorb') || firstLine.includes('tagid')) startIdx = 1;
            const parsed = [];
            for (let i = startIdx; i < lines.length; i++) {
                const parts = lines[i].split(delimiter).map(s => s.trim());
                if (parts.length >= 6) parsed.push({ code: parts[0]||'', dno: parts[1]||'', sorb: parts[2]||'', tagid: parts[3]||'', gwt: parts[4]||'', lwt: parts[5]||'' });
                else if (parts.length >= 1) parsed.push({ code: parts[0]||'', dno: parts[1]||'', sorb: parts[2]||'', tagid: parts[3]||'', gwt: parts[4]||'', lwt: parts[5]||'' });
            }
            const filtered = parsed.filter(r => r.code !== '');
            if (!filtered.length) { toast('No valid records found', 'error'); return; }
            pastedData = filtered;
            document.getElementById('pasteSummary').style.display = 'block';
            let tg = 0, tl = 0; const uniqueDnos = new Set();
            filtered.forEach(r => { const g = parseFloat(r.gwt), l = parseFloat(r.lwt); if (!isNaN(g)) tg += g; if (!isNaN(l)) tl += l; if (r.dno) uniqueDnos.add(r.dno); });
            document.getElementById('pasteStatsCount').textContent = filtered.length;
            document.getElementById('pasteStatsGwt').textContent = tg.toFixed(3);
            document.getElementById('pasteStatsLwt').textContent = tl.toFixed(3);
            document.getElementById('pasteStatsDesigns').textContent = uniqueDnos.size;
            const c = countBarcodeTypes(filtered);
            ['RB','ARB','LO','CO','SO','CD','ESO'].forEach(k => document.getElementById('pasteStats' + k).textContent = c[k.toLowerCase()]);
            document.getElementById('paste-preview-body').innerHTML = filtered.map((r, i) => `<tr><td>${i + 1}</td><td><strong>${r.code}</strong></td><td>${r.dno || '—'}</td><td style="font-size:9px;word-break:break-all;">${r.sorb || '—'}</td><td style="font-size:9px;word-break:break-all;">${r.tagid || '—'}</td><td>${r.gwt || '—'}</td><td>${r.lwt || '—'}</td></tr>`).join('');
            toast('Parsed ' + filtered.length + ' records', 'success');
        }

        function loadPasteSample() {
            const rows = [
            'B001\t117994\t5308ESO2700239-069\t123456P221\t11.571\t2.609',
            'B002\t113905\t5529SO2700116-003\t123456P222\t11.112\t0',
            'BR001\t65379\t5113SO2700185-001\t123456P223\t12.464\t0.522',
            'CP001\t96475ON\t1312RB2700500-144\t123456P224\t7.602\t0',
            'CP002\t96475ON\t1312RB2700500-144\t123456P225\t8\t0',
            'CP003\t96475ON\t1312RB2700500-144\t123456P226\t7.852\t0',
            'CP004\t96475ON\t1312RB2700500-144\t123456P227\t7.893\t0',
            'CP005\t96475ON\t1312RB2700500-144\t123456P228\t7.882\t0',
            'CP006\t96475ON\t1312RB2700500-144\t123456P229\t7.669\t0',
            'N001\t120992ON\t5300SO2700400-001\t123456P230\t10.585\t0.296',
            'N002\t120671ON\t5110SO2700219-019\t123456P231\t15.437\t0.138',
            'N003\t120671ON\t5127SO2700245-020\t123456P232\t15.446\t0.138',
            'N004\t120673ON\t5127SO2700245-019\t123456P233\t13.646\t0.057',
            'N005\t120673ON\t5016SO2700338-044\t123456P234\t14.962\t0.057',
            'N006\t120673ON\t5029SO2700401-011\t123456P235\t13.444\t0.057',
            'N007\t120671ON\t5029SO2700425-120\t123456P236\t15.529\t0.138',
            'N008\t119671ON\t1307RB2700552-082\t123456P237\t8.662\t0.136',
            'N009\t119671ON\t1307RB2700552-082\t123456P238\t8.706\t0.136',
            'N010\t119671ON\t1307RB2700552-082\t123456P239\t8.543\t0.136',
            'NS001\t116546ON\t5406SO2700217-190\t123456P240\t13.957\t0.37',
            'NS002\t116546ON\t5300SO2700401-345\t123456P241\t14.098\t0.37',
            'P001\t99669\t1105ARB2701015-013\t123456P243\t5.15\t0.42',
            'P002\t99669\t1105ARB2701015-013\t123456P244\t5.106\t0.42',
            'P003\t99669\t1105ARB2701015-013\t123456P245\t5.22\t0.42',
            'P004\t99669\t1105ARB2701015-013\t123456P246\t5.185\t0.42',
            'R001\t98703\t5203SO2700213-040\t123456P156\t6.032\t0.048',
            'R003\t101001\t5300SO2700364-185\t123456P157\t7.323\t0.306',
            'R022\t119193\t5131SO2700212-013\t123456P158\t10.191\t0.258',
            'R004\t119194A\t5144SO2700233-022\t123456P159\t10.144\t0.563',
            'R005\t119195A\t5131SO2700212-012\t123456P160\t8.203\t0.189',
            'R006\t119195A\t5105SO2700233-035\t123456P161\t8.807\t0.189',
            'R007\t93473A\t1304RB2700839-074\t123456P162\t1.111\t0',
            'R008\t119193\t5130SO2700209-034\t123456P163\t9.923\t0.258',
            'R009\t119941\t1307RB2700551-074\t123456P164\t2.262\t0',
            'R010\t119941\t1307RB2700551-074\t123456P165\t2.408\t0',
            'R011\t119941\t1307RB2700551-074\t123456P166\t2.298\t0',
            'R012\t119941\t1307RB2700551-074\t123456P167\t2.47\t0',
            'R013\t119941\t1307RB2700551-074\t123456P168\t2.444\t0',
            'R014\t119941\t1307RB2700551-074\t123456P169\t2.263\t0',
            'R015\t119941\t1307RB2700551-074\t123456P170\t2.165\t0',
            'R016\t120429\t1307RB2700551-085\t123456P171\t1.856\t0',
            'R017\t120429\t1307CD2700551-085\t123456P172\t1.778\t0',
            'R018\t120429\t1307CD2700551-085\t123456P173\t1.645\t0',
            'R019\t120429\t1307CD2700551-085\t123456P174\t1.714\t0',
            'R020\t120429\t1307CD2700551-085\t123456P175\t1.663\t0',
            'R021\t120429\t1307CD2700551-085\t123456P176\t1.746\t0',
            'R023\t120429\t1307RB2700551-085\t123456P177\t1.734\t0',
            'S001\t96099OS\t5600CO2700220-001\t123456P178\t3.892\t0.084',
            'S003\t121304OS\t1304RB2700904-133\t123456P179\t4.398\t0.16',
            'S005\t119464\t1105ARB2700859-133\t123456P180\t4.201\t0.036',
            'S007\t103063\t1105ARB2701025-004\t123456P181\t3.595\t0',
            'S009\t103063\t1105ARB2701025-004\t123456P182\t3.646\t0',
            'S011\t103063\t1105ARB2701025-004\t123456P183\t3.657\t0',
            'S013\t103063\t1105ARB2701025-004\t123456P184\t3.656\t0',
            'S015\t103063\t1105ARB2701025-004\t123456P185\t3.653\t0',
            'S017\t122275\t1105ARB2700856-076\t123456P186\t5.03\t0.075',
            'S019\t96972\t1307RB2700534-089\t123456P187\t2.942\t0'
            ];
            document.getElementById('pasteData').value = rows.join('\n');
            toast('Sample data loaded (' + rows.length + ' rows). Click Parse & Preview.', 'success');
        }

        function clearPasteData() { document.getElementById('pasteData').value = ''; document.getElementById('pasteSummary').style.display = 'none'; pastedData = []; toast('Cleared'); }

        function confirmPasteImport() {
            if (!pastedData.length) { toast('No data to import', 'error'); return; }
            const dups = getBatchDuplicates(pastedData);
            if (dups.length) { const c = dups.filter(d => d.field === 'Code').map(d => d.value); const t = dups.filter(d => d.field === 'TagId').map(d => d.value); let m = 'Duplicate(s): '; if (c.length) m += `Code: ${[...new Set(c)].join(', ')}; `; if (t.length) m += `TagId: ${[...new Set(t)].join(', ')}`; toast(m, 'error'); return; }
            manualRecords = [...manualRecords, ...pastedData];
            renderManualTables(); updateManualStats();
            toast('Imported ' + pastedData.length + ' records', 'success');
            generateLabels(manualRecords, true); updateLabelTypeStats(manualRecords);
            switchTab('labels');
            document.getElementById('pasteData').value = ''; document.getElementById('pasteSummary').style.display = 'none';
            pastedData = [];
            if (document.getElementById('panel-searchgenerate').classList.contains('active')) performSearchGenerate();
        }

        function parsePasteDataAndPrintAll() {
            parsePasteData();
            if (!pastedData.length) return;
            confirmPasteImport();
            setTimeout(() => printAllLabels(), 500);
        }

        // ==============================
        //  FONT
        // ==============================
        function applyFontChange() {
            const font = document.getElementById('barcodeFontSelector').value;
            document.querySelectorAll('.code-text, .data-section .data-line, .data-section').forEach(el => el.style.fontFamily = font);
            localStorage.setItem('rkr_selected_font', font);
            toast('Font updated', 'success');
        }

        // ==============================
        //  GENERATE LABELS
        //  On-screen: preview card (unchanged)
        //  Hidden print-only barcode uses grt.html layout
        // ==============================
        let currentBarcodeType = 'qrcode';
        let customFields = [{ name: 'DNo', value: '', enabled: true }, { name: 'SoRb', value: '', enabled: true }, { name: 'TagId', value: '', enabled: true }, { name: 'Gwt', value: '', enabled: true }];
        let generated = false;
        let currentTypeFilter = 'all';

        /* ══════════════════════════════════════════════════════════════
           QR FIX — pick a bitmap scale near the physical print size so
           the browser keeps every module when the QR is down-scaled.
           ══════════════════════════════════════════════════════════════ */
        function mbcBarcodeScale(text) {
            const t = currentBarcodeType || 'qrcode';
            const len = String(text || '').length;
            const is2D = (t === 'qrcode' || t === 'datamatrix' || t === 'aztec' || t === 'pdf417');
            if (!is2D) {
                const mods = len * 11 + 40;
                return Math.max(1, Math.min(6, Math.floor(760 / Math.max(1, mods))));
            }
            let modules = 25;
            if (len > 250) modules = 57;
            else if (len > 200) modules = 53;
            else if (len > 160) modules = 49;
            else if (len > 122) modules = 45;
            else if (len > 90) modules = 41;
            else if (len > 61) modules = 37;
            else if (len > 38) modules = 33;
            else if (len > 20) modules = 29;
            return Math.max(2, Math.min(16, Math.floor(400 / modules)));
        }

        const PREVIEW_SHAPES = ['oval', 'rounded', 'soft', 'square', 'ticket', 'octagon', 'leaf', 'arch', 'note', 'hex', 'shield', 'tab'];
        function setPreviewShape(shape, save = true) {
            if (!PREVIEW_SHAPES.includes(shape)) shape = 'leaf';
            const container = document.getElementById('labels-container');
            if (container) { PREVIEW_SHAPES.forEach(sh => container.classList.remove('pv-shape-' + sh)); container.classList.add('pv-shape-' + shape); }
            const sel = document.getElementById('previewShapeSelector'); if (sel) sel.value = shape;
            if (save) { try { localStorage.setItem('rkr_preview_shape_v2', shape); } catch (e) {} }
        }

        function setPreviewCols(n, save = true) {
            n = Math.min(8, Math.max(1, parseInt(n, 10) || 6));
            const container = document.getElementById('labels-container');
            if (container) { container.style.setProperty('--pv-cols', n); container.classList.toggle('pv-dense', n >= 5); }
            const sel = document.getElementById('previewColsSelector'); if (sel) sel.value = String(n);
            if (save) { try { localStorage.setItem('rkr_preview_cols', String(n)); } catch (e) {} }
        }

        function generateLabels(data, isManual = false) {
            const container = document.getElementById('labels-container');
            container.innerHTML = '';
            let savedShape = 'leaf'; try { savedShape = localStorage.getItem('rkr_preview_shape_v2') || 'leaf'; } catch (e) {}
            setPreviewShape(savedShape, false);
            let savedCols = '6'; try { savedCols = localStorage.getItem('rkr_preview_cols') || '6'; } catch (e) {}
            setPreviewCols(savedCols, false);
            if (!data || !data.length) {
                container.innerHTML = `<div style="text-align:center;padding:40px 0;color:#999;"><div style="font-size:40px;margin-bottom:10px;">🏷️</div><div style="font-size:14px;font-weight:600;margin-bottom:4px;">No records to generate</div><div style="font-size:12px;font-family:'Courier New',monospace;">Add records manually or upload an Excel file</div></div>`;
                return;
            }
            const selectedFont = document.getElementById('barcodeFontSelector').value;
            localStorage.setItem('rkr_selected_font', selectedFont);
            const codeFontSize = parseFloat(document.getElementById('custom-code-font-size')?.value) || 7.0;
            const dataFontSize = parseFloat(document.getElementById('custom-data-font-size')?.value) || 9.0;
            const lineGap = parseFloat(document.getElementById('custom-line-gap')?.value) || 4.05;
            const dataLeft = parseFloat(document.getElementById('custom-data-left')?.value) || 40.50;
            const dataTop = parseFloat(document.getElementById('custom-data-top')?.value) || 2.70;
            const dataWidth = parseFloat(document.getElementById('custom-data-width')?.value) || 52.0;
            const bgColor = document.getElementById('custom-bg-color')?.value || '#ffffff';
            const textColor = document.getElementById('custom-text-color')?.value || '#0f172a';
            const qr1Offset = parseFloat(document.getElementById('custom-qr1-offset')?.value) || 11.15;
            const qr1Top = Math.min(parseFloat(document.getElementById('custom-qr1-top')?.value) || 3.60, 3.60);
            const activeFields = customFields.filter(f => f.enabled);
            const pvLinearCls = ['qrcode', 'datamatrix', 'aztec', 'pdf417'].includes(currentBarcodeType || 'qrcode') ? '' : ' bc-linear';
            const labelTypeColors = { rb: '#2c6b9e', arb: '#1d7a4a', lo: '#b85b1a', co: '#7d3c8e', so: '#e67e22', cd: '#c0392b', eso: '#16a085' };

            data.forEach((row, index) => {
                const code = row.code || '', dno = row.dno || '', sorb = row.sorb || '', tagId = row.tagid || '';
                const gwt = row.gwt || '', lwt = row.lwt || '';
                let displayTagId = tagId || 'N/A';
                let combinedGwt = (gwt && lwt) ? `${gwt}/${lwt}` : (gwt || lwt || 'N/A');

                const rowDiv = document.createElement('div');
                rowDiv.className = 'label-item-wrapper';
                rowDiv.id = `label-item-${index}`;
                const type = getBarcodeType(code, sorb);
                rowDiv.dataset.type = type; rowDiv.dataset.code = code; rowDiv.dataset.dno = dno;
                rowDiv.dataset.sorb = sorb; rowDiv.dataset.tagid = tagId; rowDiv.dataset.gwt = gwt; rowDiv.dataset.lwt = lwt;

                let dataSectionHtml = '';
                const displayFields = (activeFields.length ? activeFields : customFields).slice(0, 6);
                const typeColor = labelTypeColors[type] || '#7f8c8d';
                let previewFieldsHtml = '';
                displayFields.forEach(f => {
                    let val = ''; const fn = f.name.toLowerCase();
                    if (fn === 'code') val = code;
                    else if (fn === 'dno') val = dno;
                    else if (fn === 'sorb') val = sorb;
                    else if (fn === 'tagid') val = displayTagId;
                    else if (fn === 'gwt') val = combinedGwt;
                    else if (fn === 'lwt') val = lwt;
                    else if (row[fn]) val = row[fn];
                    else val = f.value || '';
                    if (val && val !== 'N/A') {
                        if (f.name === 'SoRb' || f.name === 'TagId') dataSectionHtml += `<span class="data-line" style="font-family: ${selectedFont}; font-size: ${dataFontSize}px;">${val}</span>`;
                        else dataSectionHtml += `<span class="data-line" style="font-family: ${selectedFont}; font-size: ${dataFontSize}px;">${f.name} : ${val}</span>`;
                        previewFieldsHtml += `<div class="label-preview-fieldline"><b>${f.name}:</b> <span title="${val}">${val}</span></div>`;
                    }
                });
                if (!dataSectionHtml) {
                    dataSectionHtml = `<span class="data-line">DNo : ${dno}</span><span class="data-line">${sorb}</span><span class="data-line">${displayTagId}</span><span class="data-line">Gwt : ${combinedGwt}</span>`;
                    previewFieldsHtml = `<div class="label-preview-fieldline"><b>DNo:</b> <span title="${dno}">${dno}</span></div>
                        <div class="label-preview-fieldline"><b>SoRb:</b> <span title="${sorb}">${sorb}</span></div>
                        <div class="label-preview-fieldline"><b>TagId:</b> <span title="${displayTagId}">${displayTagId}</span></div>
                        <div class="label-preview-fieldline"><b>Gwt:</b> <span title="${combinedGwt}">${combinedGwt}</span></div>`;
                }

                rowDiv.innerHTML = `
                    <input type="checkbox" class="label-checkbox" id="label-chk-${index}" data-index="${index}" checked>
                    <div class="label-row-container" id="label-row-${index}">
                        <div class="label-wrapper label-print-only" style="background-color:${bgColor};">
                            <div class="label-card" style="background-color:${bgColor};">
                                <canvas id="qr1-${index}" class="qr1-canvas" style="left:${qr1Offset}mm;top:${qr1Top}mm;width:11.1mm;height:11.1mm;"></canvas>
                                <div class="qr2-container" style="left:25.15mm;top:3.60mm;">
                                    <canvas id="qr2-${index}" class="qr2-canvas" style="width:8.5mm;height:8.5mm;"></canvas>
                                    <span class="code-text" style="font-family: ${selectedFont}; font-size: ${codeFontSize}px; color:${textColor};">${code}</span>
                                </div>
                                <div class="data-section" style="font-family: ${selectedFont}; font-size: ${dataFontSize}px; gap: ${lineGap}px; left:${dataLeft}mm; top:${dataTop}mm; width:${dataWidth}mm; color:${textColor};">
                                    ${dataSectionHtml}
                                </div>
                            </div>
                        </div>
                        <div class="stats-card label-preview-card${pvLinearCls}" onclick="this.classList.toggle('label-selected')" title="Click to mark/unmark this label (preview only)">
                            <div class="stats-icon" style="background:${typeColor};--ring-color:${typeColor};">${(type || 'N/A').toUpperCase()}</div>
                            <div class="stats-content">
                                ${previewFieldsHtml}
                            </div>
                            <div class="label-preview-bc"><canvas id="pv-${index}"></canvas></div>
                        </div>
                        <button class="print-single-btn" onclick="printSingleLabel(${index})">▶ Print This</button>
                    </div>
                `;
                container.appendChild(rowDiv);

                const bcid = currentBarcodeType || 'qrcode';
                const sc1 = mbcBarcodeScale(sorb || 'N/A');
                const sc2 = mbcBarcodeScale(tagId || 'N/A');
                try {
                    bwipjs.toCanvas(`qr1-${index}`, { bcid, text: sorb || 'N/A', scale: sc1, monochrome: true, padding: 0, includetext: false });
                    bwipjs.toCanvas(`qr2-${index}`, { bcid, text: tagId || 'N/A', scale: sc2, monochrome: true, padding: 0, includetext: false });
                } catch (err) {
                    try {
                        bwipjs.toCanvas(`qr1-${index}`, { bcid: 'qrcode', text: sorb || 'N/A', scale: sc1, monochrome: true, padding: 0, includetext: false });
                        bwipjs.toCanvas(`qr2-${index}`, { bcid: 'qrcode', text: tagId || 'N/A', scale: sc2, monochrome: true, padding: 0, includetext: false });
                    } catch (e2) {}
                }
                try {
                    bwipjs.toCanvas(`pv-${index}`, { bcid, text: tagId || sorb || 'N/A', scale: sc2, monochrome: true, padding: 0, includetext: false });
                } catch (err) {
                    try { bwipjs.toCanvas(`pv-${index}`, { bcid: 'qrcode', text: tagId || sorb || 'N/A', scale: sc2, monochrome: true, padding: 0, includetext: false }); } catch (e3) {}
                }
            });
            updateSelectAllState(); generated = true;
            updateLabelTypeStats(data); applyTypeFilter(currentTypeFilter);
        }

        function clearLabelsPreview() {
            const container = document.getElementById('labels-container');
            container.innerHTML = `<div style="grid-column:1/-1;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;min-height:55vh;color:#999;"><div style="display:flex;align-items:center;justify-content:center;gap:10px;"><span style="font-size:36px;line-height:1;">🏷️</span><span style="font-size:16px;font-weight:600;">No labels generated</span></div></div>`;
            ['RB','ARB','LO','CO','SO','CD','ESO','Total'].forEach(k => document.getElementById('labelStats' + k).textContent = '0');
            document.getElementById('selectAllLabels').checked = false;
        }

        function updateLabelTypeStats(data) {
            const c = countBarcodeTypes(data);
            ['RB','ARB','LO','CO','SO','CD','ESO'].forEach(k => document.getElementById('labelStats' + k).textContent = c[k.toLowerCase()]);
            document.getElementById('labelStatsTotal').textContent = data.length;
        }

        function filterLabelsByType(type) {
            currentTypeFilter = type;
            document.querySelectorAll('.type-filter-buttons .btn-30-type').forEach(btn => btn.classList.remove('active-filter'));
            document.querySelectorAll(`.type-filter-buttons .btn-30-type[data-type="${type}"]`).forEach(btn => btn.classList.add('active-filter'));
            applyTypeFilter(type);
        }

        const LABEL_TYPE_GROUPS = { 'grp-yellow': ['arb', 'rb', 'lo'], 'grp-green': ['cd', 'co'] };
        const LABEL_GROUP_NAMES = { 'grp-yellow': 'ARB+RB+LO', 'grp-green': 'CD+CO' };
        function labelTypeMatches(itemType, filter) { return filter === 'all' || itemType === filter || (LABEL_TYPE_GROUPS[filter] || []).indexOf(itemType) !== -1; }
        function applyTypeFilter(type) {
            document.querySelectorAll('.label-item-wrapper').forEach(item => {
                const itemType = item.dataset.type || 'other';
                item.style.display = labelTypeMatches(itemType, type) ? 'flex' : 'none';
            });
            updateSelectAllState();
        }

        function filterLabels() {
            const query = document.getElementById('labelSearchInput').value.toLowerCase().trim();
            document.querySelectorAll('.label-item-wrapper').forEach(item => {
                const type = item.dataset.type || 'other';
                const typePass = labelTypeMatches(type, currentTypeFilter);
                if (!typePass) { item.style.display = 'none'; return; }
                const row = item.querySelector('.label-row-container');
                if (!row) { item.style.display = 'none'; return; }
                let combinedText = '';
                row.querySelectorAll('.code-text, .data-line').forEach(el => combinedText += el.textContent + ' ');
                item.style.display = (query === '' || combinedText.toLowerCase().includes(query)) ? 'flex' : 'none';
            });
            updateSelectAllState();
        }

        /* Colour-coded printer instructions for filtered print buttons */
        const PRINT_COLOUR_BY_TYPE = { rb: ['Yellow', '#f5c518'], arb: ['Yellow', '#f5c518'], lo: ['Yellow', '#f5c518'], co: ['Green', '#2e9e4f'], cd: ['Green', '#2e9e4f'], so: ['White', '#ffffff'], eso: ['White', '#ffffff'], 'grp-yellow': ['Yellow', '#f5c518'], 'grp-green': ['Green', '#2e9e4f'] };
        function printByType(type) {
            filterLabelsByType(type);
            const visible = document.querySelectorAll('.label-item-wrapper:not([style*="display: none"])').length;
            if (!visible) { toast('No labels to print', 'error'); return; }
            const c = PRINT_COLOUR_BY_TYPE[type];
            const PRINT_MSG_OVERRIDE = { rb: 'Please Insert The Yellow Barcode In Your Printer', arb: 'Please Insert The Yellow Barcode In Your Printer', 'grp-yellow': 'Please Insert The Yellow Barcode In Your Printer' };
            const msg = PRINT_MSG_OVERRIDE[type] || (c ? `Please Insert The ${c[0]} Colour Barcode In Your Printer` : 'Please Insert The Colour Barcode In Your Printer');
            const ov = document.getElementById('printConfirmOverlay');
            document.getElementById('printConfirmMsg').textContent = msg;
            document.getElementById('printConfirmSwatch').style.background = c ? c[1] : '#ccc';
            document.getElementById('printConfirmSub').textContent = (LABEL_GROUP_NAMES[type] || type.toUpperCase()) + ' · ' + visible + ' label(s)';
            ov.classList.add('show');
        }
        function cancelPrintConfirm() { document.getElementById('printConfirmOverlay').classList.remove('show'); }
        function confirmPrintConfirm() { cancelPrintConfirm(); printAllLabels(); }

        /* Dynamic Island "Data Searching" indicator for every search box */
        const SEARCH_INPUT_IDS = ['labelSearchInput', 'historySearchInput', 'search-generate-input', 'chatUserSearch'];
        let _searchIslandTimer = null;
        function showSearchingIsland() {
            clearTimeout(_searchIslandTimer);
            _searchIslandTimer = setTimeout(() => { if (typeof window.islandToast === 'function') window.islandToast('Data Searching........', 'info'); }, 250);
        }
        document.addEventListener('input', e => {
            if (!e.target || !SEARCH_INPUT_IDS.includes(e.target.id)) return;
            showSearchingIsland();
        });
        document.addEventListener('click', e => {
            if (e.target.closest && e.target.closest('#panel-searchgenerate .btn-30-primary')) showSearchingIsland();
        });

        function toggleAllLabels() {
            const checked = document.getElementById('selectAllLabels').checked;
            document.querySelectorAll('.label-item-wrapper:not([style*="display: none"]) .label-checkbox').forEach(cb => cb.checked = checked);
        }

        function updateSelectAllState() {
            const visible = document.querySelectorAll('.label-item-wrapper:not([style*="display: none"]) .label-checkbox');
            const checked = document.querySelectorAll('.label-item-wrapper:not([style*="display: none"]) .label-checkbox:checked');
            const sa = document.getElementById('selectAllLabels');
            if (sa) sa.checked = visible.length > 0 && visible.length === checked.length;
        }

        document.addEventListener('change', e => { if (e.target.classList.contains('label-checkbox')) updateSelectAllState(); });

        // ==============================
        //  PRINT HISTORY
        // ==============================
        window.printHistoryLog = [];
        try { const saved = localStorage.getItem('rkr_print_history'); if (saved) window.printHistoryLog = JSON.parse(saved); } catch (e) { window.printHistoryLog = []; }
        function savePrintHistory() { try { localStorage.setItem('rkr_print_history', JSON.stringify(window.printHistoryLog)); } catch (e) {} }

        function logPrintHistory(items) {
            if (window.__isHistoryReprint) return;
            if (!items || !items.length) return;
            const now = Date.now();
            items.forEach((el, i) => {
                const code = el.dataset ? (el.dataset.code || '') : (el.code || '');
                const dno = el.dataset ? (el.dataset.dno || '') : (el.dno || '');
                const sorb = el.dataset ? (el.dataset.sorb || '') : (el.sorb || '');
                const tagid = el.dataset ? (el.dataset.tagid || '') : (el.tagid || '');
                const gwt = el.dataset ? (el.dataset.gwt || '') : (el.gwt || '');
                const lwt = el.dataset ? (el.dataset.lwt || '') : (el.lwt || '');
                if (!code && !tagid) return;
                window.printHistoryLog.unshift({ id: now + '-' + i + '-' + Math.random().toString(36).slice(2, 7), code, dno, sorb, tagid, gwt, lwt, type: getBarcodeType(code, sorb), ts: now });
            });
            savePrintHistory();
            if (document.getElementById('panel-history')?.classList.contains('active')) renderHistoryPanel();
        }

        function historyFormatDate(ts) { const d = new Date(ts); const p = n => String(n).padStart(2, '0'); return p(d.getDate()) + '/' + p(d.getMonth() + 1) + '/' + d.getFullYear() + ' ' + p(d.getHours()) + ':' + p(d.getMinutes()); }

        function getFilteredHistory() {
            const q = (document.getElementById('historySearchInput')?.value || '').toLowerCase().trim();
            const cat = document.getElementById('historyCategoryFilter')?.value || 'all';
            const fromVal = document.getElementById('historyFromDate')?.value || '';
            const toVal = document.getElementById('historyToDate')?.value || '';
            const fromTs = fromVal ? new Date(fromVal + 'T00:00:00').getTime() : null;
            const toTs = toVal ? new Date(toVal + 'T23:59:59').getTime() : null;
            return window.printHistoryLog.filter(r => {
                if (cat !== 'all' && r.type !== cat) return false;
                if (fromTs !== null && r.ts < fromTs) return false;
                if (toTs !== null && r.ts > toTs) return false;
                if (q) { const hay = [r.code, r.dno, r.sorb, r.tagid, r.type, r.gwt, r.lwt, historyFormatDate(r.ts)].join(' ').toLowerCase(); if (!hay.includes(q)) return false; }
                return true;
            });
        }

        function renderHistoryPanel() {
            const rows = getFilteredHistory();
            document.getElementById('historyStatsTotal').textContent = window.printHistoryLog.length;
            const tbody = document.getElementById('historyTableBody');
            if (!rows.length) { tbody.innerHTML = `<tr><td colspan="10" style="text-align:center;padding:24px;color:#999;">No print history found.</td></tr>`; }
            else {
                tbody.innerHTML = rows.map(r => `<tr>
                    <td><input type="checkbox" class="history-checkbox" data-hid="${r.id}"></td>
                    <td><strong>${r.code || '—'}</strong></td><td>${r.dno || '—'}</td>
                    <td style="font-size:9px;word-break:break-all;">${r.sorb || '—'}</td>
                    <td style="font-size:9px;word-break:break-all;">${r.tagid || '—'}</td>
                    <td>${r.gwt || '—'}</td><td>${r.lwt || '—'}</td>
                    <td><span class="history-badge ${r.type}">${r.type.toUpperCase()}</span></td>
                    <td>${historyFormatDate(r.ts)}</td>
                    <td><button class="history-print-btn" onclick="printHistorySingleRow('${r.id}')">Print</button></td>
                </tr>`).join('');
            }
            document.getElementById('selectAllHistory').checked = false;
            renderHistoryPieChart(rows);
        }

        let historyPieChartInstance = null;
        function renderHistoryPieChart(rows) {
            const canvas = document.getElementById('historyPieChart');
            const emptyMsg = document.getElementById('historyChartEmpty');
            if (!canvas) return;
            const weightByType = {}, qtyByType = {};
            rows.forEach(r => { const w = mtsNum(r.gwt) + mtsNum(r.lwt); weightByType[r.type] = (weightByType[r.type] || 0) + w; qtyByType[r.type] = (qtyByType[r.type] || 0) + 1; });
            const labels = Object.keys(weightByType).filter(k => weightByType[k] > 0);
            if (!labels.length || typeof Chart === 'undefined') { canvas.style.display = 'none'; emptyMsg.style.display = 'block'; if (historyPieChartInstance) { historyPieChartInstance.destroy(); historyPieChartInstance = null; } return; }
            canvas.style.display = 'block'; emptyMsg.style.display = 'none';
            const colorMap = { rb: '#2c6b9e', arb: '#1d7a4a', lo: '#b85b1a', co: '#7d3c8e', so: '#e67e22', cd: '#c0392b', eso: '#16a085', bg: '#8e44ad', ch: '#2980b9', pn: '#d35400', er: '#27ae60', other: '#607d8b' };
            const data = labels.map(l => weightByType[l].toFixed(3));
            const colors = labels.map(l => colorMap[l] || '#999');
            const qtys = labels.map(l => qtyByType[l] || 0);
            if (historyPieChartInstance) historyPieChartInstance.destroy();
            historyPieChartInstance = new Chart(canvas.getContext('2d'), {
                type: 'pie',
                data: { labels: labels.map((l, i) => l.toUpperCase() + ' (' + qtys[i] + ' pcs)'), datasets: [{ data, backgroundColor: colors }] },
                options: { responsive: false, plugins: { legend: { position: 'bottom', labels: { font: { size: 10 } } }, tooltip: { callbacks: { label: ctx => labels[ctx.dataIndex].toUpperCase() + ': ' + qtys[ctx.dataIndex] + ' pcs, ' + data[ctx.dataIndex] + ' g' } } } }
            });
        }

        function toggleAllHistory() { const checked = document.getElementById('selectAllHistory').checked; document.querySelectorAll('#historyTableBody .history-checkbox').forEach(cb => cb.checked = checked); }

        function historyPrintRecords(records) {
            if (!records || !records.length) { toast('No records to print', 'error'); return; }
            const plain = records.map(r => ({ code: r.code, dno: r.dno, sorb: r.sorb, tagid: r.tagid, gwt: r.gwt, lwt: r.lwt }));
            generateLabels(plain, false);
            document.querySelectorAll('#labels-container .label-item-wrapper').forEach(item => item.style.display = '');
            window.__isHistoryReprint = true;
            setTimeout(() => { printAllLabels(); window.__isHistoryReprint = false; }, 350);
        }

        function printHistorySingleRow(hid) {
            const rec = window.printHistoryLog.find(r => r.id === hid);
            if (!rec) { toast('Record not found', 'error'); return; }
            openHistoryEditBeforePrint([rec]);
        }

        function printHistorySelected() {
            const selected = document.querySelectorAll('#historyTableBody .history-checkbox:checked');
            if (!selected.length) { toast('No history records selected', 'error'); return; }
            const ids = Array.from(selected).map(cb => cb.dataset.hid);
            const records = window.printHistoryLog.filter(r => ids.includes(r.id));
            openHistoryEditBeforePrint(records);
        }

        function openHistoryEditBeforePrint(records) {
            const rowsHtml = records.map(r => `
                <tr data-hid="${r.id}">
                    <td style="padding:6px 8px;font-size:11px;border:1px solid #eee;">
                        <strong>${r.code || '—'}</strong><br>
                        <span style="font-size:9px;color:#888;">${r.tagid || 'No TagId'}</span>
                    </td>
                    <td style="padding:6px 8px;border:1px solid #eee;">
                        <input type="number" step="0.001" class="hist-edit-gwt" value="${r.gwt || ''}" style="width:100px;padding:5px 7px;border:1px solid #cfd8e3;border-radius:4px;font-family:'Courier New',monospace;font-size:11px;text-align:right;">
                    </td>
                    <td style="padding:6px 8px;border:1px solid #eee;">
                        <input type="number" step="0.001" class="hist-edit-lwt" value="${r.lwt || ''}" style="width:100px;padding:5px 7px;border:1px solid #cfd8e3;border-radius:4px;font-family:'Courier New',monospace;font-size:11px;text-align:right;">
                    </td>
                </tr>`).join('');

            const content = `
                <div style="font-size:11px;color:#555;margin-bottom:10px;padding:8px 10px;background:#f0f7fc;border-left:3px solid var(--gold);border-radius:4px;">
                    <i class="fa fa-info-circle" style="color:var(--gold);"></i>
                    Review or correct <strong>Gwt</strong> &amp; <strong>Lwt</strong> for each label. Click <strong>Confirm &amp; Print</strong> to save &amp; print.
                </div>
                <div class="table-container" style="max-height:340px;overflow:auto;border:1px solid #e5e5e5;border-radius:4px;">
                    <table class="data-table" id="historyEditPrintTable" style="table-layout:auto;">
                        <thead>
                            <tr>
                                <th style="width:auto;padding:6px 8px;background:#f9fafc;">Code / TagId</th>
                                <th style="width:120px;padding:6px 8px;background:#f9fafc;">Gwt</th>
                                <th style="width:120px;padding:6px 8px;background:#f9fafc;">Lwt</th>
                            </tr>
                        </thead>
                        <tbody>${rowsHtml}</tbody>
                    </table>
                </div>
                <div style="margin-top:12px;display:flex;gap:8px;justify-content:flex-end;align-items:center;">
                    <span style="font-size:10px;color:#888;margin-right:auto;">
                        <i class="fa fa-tags"></i> ${records.length} label${records.length > 1 ? 's' : ''} will be printed
                    </span>
                    <button class="btn-30 btn-30-outline" onclick="document.getElementById('detailModal').style.display='none'; __resetDetailModalWidth();">
                        Cancel
                    </button>
                    <button class="btn-30 btn-30-success" onclick="confirmHistoryEditPrint()" style="font-size:10px;height:28px;padding:0 16px;">
                        Confirm &amp; Print
                    </button>
                </div>`;

            window.__historyEditPrintRecords = records;
            showDetail('✏️ Edit Weights Before Printing — ' + records.length + ' Record' + (records.length > 1 ? 's' : ''), content);
            setTimeout(() => {
                const card = document.querySelector('#detailModal .detail-card');
                if (card) { card.style.maxWidth = '560px'; card.style.width = '95%'; }
                const firstInput = document.querySelector('#historyEditPrintTable .hist-edit-gwt');
                if (firstInput) firstInput.focus();
            }, 50);
        }

        function confirmHistoryEditPrint() {
            const records = window.__historyEditPrintRecords || [];
            const rows = document.querySelectorAll('#historyEditPrintTable tbody tr');
            rows.forEach(row => {
                const hid = row.dataset.hid;
                const gwtVal = row.querySelector('.hist-edit-gwt').value;
                const lwtVal = row.querySelector('.hist-edit-lwt').value;
                const rec = records.find(r => r.id === hid); if (rec) { rec.gwt = gwtVal; rec.lwt = lwtVal; }
                const logRec = window.printHistoryLog.find(r => r.id === hid); if (logRec) { logRec.gwt = gwtVal; logRec.lwt = lwtVal; }
            });
            savePrintHistory();
            document.getElementById('detailModal').style.display = 'none';
            __resetDetailModalWidth();
            renderHistoryPanel();
            historyPrintRecords(records);
        }

        function printHistoryAll() {
            const rows = getFilteredHistory();
            if (!rows.length) { toast('No records to print', 'error'); return; }
            openHistoryEditBeforePrint(rows);
        }

        // ==============================
        //  PRINT
        // ==============================
        function printAllLabels() {
            const visibleItems = document.querySelectorAll('.label-item-wrapper:not([style*="display: none"])');
            if (!visibleItems.length) { toast('No labels to print', 'error'); return; }
            const selectedFont = document.getElementById('barcodeFontSelector').value;
            document.querySelectorAll('.label-item-wrapper').forEach(item => { item.classList.remove('to-print'); const row = item.querySelector('.label-row-container'); if (row) row.classList.remove('to-print'); });
            visibleItems.forEach(item => {
                item.classList.add('to-print');
                const row = item.querySelector('.label-row-container'); if (row) row.classList.add('to-print');
                const codeText = item.querySelector('.code-text'), dataLines = item.querySelectorAll('.data-section .data-line'), dataSection = item.querySelector('.data-section');
                if (codeText) codeText.style.fontFamily = selectedFont;
                if (dataSection) dataSection.style.fontFamily = selectedFont;
                dataLines.forEach(el => el.style.fontFamily = selectedFont);
            });
            logPrintHistory(Array.from(visibleItems));
            setTimeout(() => window.print(), 400);
            setTimeout(() => { document.querySelectorAll('.label-item-wrapper').forEach(item => { item.classList.remove('to-print'); const row = item.querySelector('.label-row-container'); if (row) row.classList.remove('to-print'); }); }, 2500);
        }

        function printSelectedLabels() {
            const selectedCheckboxes = document.querySelectorAll('.label-item-wrapper:not([style*="display: none"]) .label-checkbox:checked');
            if (!selectedCheckboxes.length) { toast('No labels selected', 'error'); return; }
            const allItems = document.querySelectorAll('.label-item-wrapper');
            const selectedFont = document.getElementById('barcodeFontSelector').value;
            allItems.forEach(item => { item.classList.remove('to-print'); const row = item.querySelector('.label-row-container'); if (row) row.classList.remove('to-print'); });
            let selectedCount = 0;
            selectedCheckboxes.forEach(cb => {
                const parentWrapper = cb.closest('.label-item-wrapper');
                if (parentWrapper) {
                    parentWrapper.classList.add('to-print');
                    const row = parentWrapper.querySelector('.label-row-container');
                    if (row) {
                        row.classList.add('to-print'); selectedCount++;
                        const codeText = parentWrapper.querySelector('.code-text'), dataLines = parentWrapper.querySelectorAll('.data-section .data-line'), dataSection = parentWrapper.querySelector('.data-section');
                        if (codeText) codeText.style.fontFamily = selectedFont;
                        if (dataSection) dataSection.style.fontFamily = selectedFont;
                        dataLines.forEach(el => el.style.fontFamily = selectedFont);
                    }
                }
            });
            if (!selectedCount) { toast('No matching labels found', 'error'); return; }
            logPrintHistory(Array.from(document.querySelectorAll('.label-item-wrapper.to-print')));
            setTimeout(() => window.print(), 400);
            setTimeout(() => { allItems.forEach(item => { item.classList.remove('to-print'); const row = item.querySelector('.label-row-container'); if (row) row.classList.remove('to-print'); }); }, 2500);
        }

        function printSingleLabel(index) {
            const allItems = document.querySelectorAll('.label-item-wrapper');
            const selectedFont = document.getElementById('barcodeFontSelector').value;
            allItems.forEach(item => { item.classList.remove('to-print'); const row = item.querySelector('.label-row-container'); if (row) row.classList.remove('to-print'); });
            let found = false;
            allItems.forEach(item => {
                const row = item.querySelector('.label-row-container');
                if (row && row.id === 'label-row-' + index) {
                    item.classList.add('to-print'); row.classList.add('to-print'); found = true;
                    const codeText = item.querySelector('.code-text'), dataLines = item.querySelectorAll('.data-section .data-line'), dataSection = item.querySelector('.data-section');
                    if (codeText) codeText.style.fontFamily = selectedFont;
                    if (dataSection) dataSection.style.fontFamily = selectedFont;
                    dataLines.forEach(el => el.style.fontFamily = selectedFont);
                }
            });
            if (!found) { toast('Label not found', 'error'); return; }
            logPrintHistory(Array.from(document.querySelectorAll('.label-item-wrapper.to-print')));
            setTimeout(() => window.print(), 400);
            setTimeout(() => { allItems.forEach(item => { item.classList.remove('to-print'); const row = item.querySelector('.label-row-container'); if (row) row.classList.remove('to-print'); }); }, 2500);
        }

        // ==============================
        //  CUSTOMIZE
        // ==============================
        function applyFormatSettings() { toast('Format settings applied.', 'success'); }
        function resetFormatSettings() { document.getElementById('custom-code-font-size').value = '7.0'; document.getElementById('custom-data-font-size').value = '9.0'; document.getElementById('custom-line-gap').value = '4.05'; document.getElementById('custom-data-left').value = '40.50'; document.getElementById('custom-data-top').value = '2.70'; document.getElementById('custom-data-width').value = '52.0'; document.getElementById('custom-qr1-offset').value = '11.15'; document.getElementById('custom-qr1-top').value = '4.00'; toast('Format settings reset', 'success'); }
        function applyQrAlignment() { toast('QR alignment applied.', 'success'); }
        function applyLayoutSettings() { toast('Layout settings applied.', 'success'); }
        function applyColorSettings() { toast('Color settings applied.', 'success'); }
        function resetColorSettings() { document.getElementById('custom-bg-color').value = '#ffffff'; document.getElementById('custom-text-color').value = '#0f172a'; toast('Colors reset', 'success'); }

        function saveCustomPreset() {
            const preset = { codeFontSize: document.getElementById('custom-code-font-size').value, dataFontSize: document.getElementById('custom-data-font-size').value, lineGap: document.getElementById('custom-line-gap').value, dataLeft: document.getElementById('custom-data-left').value, dataTop: document.getElementById('custom-data-top').value, dataWidth: document.getElementById('custom-data-width').value, qr1Offset: document.getElementById('custom-qr1-offset').value, qr1Top: document.getElementById('custom-qr1-top').value, bgColor: document.getElementById('custom-bg-color').value, textColor: document.getElementById('custom-text-color').value };
            try { localStorage.setItem('rkr_custom_preset', JSON.stringify(preset)); toast('Preset saved!', 'success'); } catch (e) { toast('Error saving preset', 'error'); }
        }

        function loadCustomPreset() {
            try {
                const saved = localStorage.getItem('rkr_custom_preset'); if (!saved) { toast('No preset found', 'error'); return; }
                const p = JSON.parse(saved);
                document.getElementById('custom-code-font-size').value = p.codeFontSize || '7.0';
                document.getElementById('custom-data-font-size').value = p.dataFontSize || '9.0';
                document.getElementById('custom-line-gap').value = p.lineGap || '4.05';
                document.getElementById('custom-data-left').value = p.dataLeft || '40.50';
                document.getElementById('custom-data-top').value = p.dataTop || '2.70';
                document.getElementById('custom-data-width').value = p.dataWidth || '52.0';
                document.getElementById('custom-qr1-offset').value = p.qr1Offset || '11.15';
                document.getElementById('custom-qr1-top').value = p.qr1Top || '3.60';
                document.getElementById('custom-bg-color').value = p.bgColor || '#ffffff';
                document.getElementById('custom-text-color').value = p.textColor || '#0f172a';
                toast('Preset loaded!', 'success');
            } catch (e) { toast('Error loading preset', 'error'); }
        }

        function applyAllCustomSettings() {
            applyFormatSettings(); applyQrAlignment(); applyLayoutSettings(); applyColorSettings();
            toast('All custom settings applied.', 'success');
            if (manualRecords.length > 0) { generateLabels(manualRecords, true); updateLabelTypeStats(manualRecords); }
        }

        // ==============================
        //  MANAGE FIELDS
        // ==============================
        function renderFieldList() {
            const container = document.getElementById('field-list-container'); if (!container) return;
            container.innerHTML = customFields.map((f, i) => `<div class="field-item"><i class="fa ${f.enabled ? 'fa-check-circle' : 'fa-circle-o'}" style="color:${f.enabled ? '#00a65a' : '#999'};"></i><span class="field-name">${f.name}</span><span style="font-size:8px;color:#999;font-style:italic;">${f.value || ''}</span><button class="field-toggle" onclick="toggleField(${i})" title="Toggle visibility"><i class="fa ${f.enabled ? 'fa-eye' : 'fa-eye-slash'}"></i></button>${i >= 4 ? `<button class="field-toggle" onclick="removeCustomField(${i})" style="color:#dd4b39;" title="Remove field"><i class="fa fa-trash"></i></button>` : ''}<span style="font-size:8px;color:#888;margin-left:3px;">${f.enabled ? 'Visible' : 'Hidden'}</span></div>`).join('');
            updateFieldPreview();
        }

        function toggleField(index) {
            customFields[index].enabled = !customFields[index].enabled;
            renderFieldList();
            if (manualRecords.length > 0) { generateLabels(manualRecords, true); updateLabelTypeStats(manualRecords); }
        }

        function resetFieldsToDefault() {
            customFields = [{ name: 'DNo', value: '', enabled: true }, { name: 'SoRb', value: '', enabled: true }, { name: 'TagId', value: '', enabled: true }, { name: 'Gwt', value: '', enabled: true }];
            renderFieldList();
            if (manualRecords.length > 0) { generateLabels(manualRecords, true); updateLabelTypeStats(manualRecords); }
            toast('Fields reset to default', 'success');
        }

        function addCustomField() {
            const name = document.getElementById('new-field-name').value.trim();
            const value = document.getElementById('new-field-value').value.trim();
            if (!name) { toast('Please enter a field name', 'error'); return; }
            if (customFields.some(f => f.name.toLowerCase() === name.toLowerCase())) { toast('Field already exists', 'error'); return; }
            customFields.push({ name, value: value || '', enabled: true });
            document.getElementById('new-field-name').value = ''; document.getElementById('new-field-value').value = '';
            renderFieldList(); toast('Field added: ' + name, 'success');
            if (manualRecords.length > 0) { generateLabels(manualRecords, true); updateLabelTypeStats(manualRecords); }
        }

        function removeCustomField(index) { if (index < 4) { toast('Cannot remove default fields', 'error'); return; } customFields.splice(index, 1); renderFieldList(); toast('Field removed', 'success'); if (manualRecords.length > 0) { generateLabels(manualRecords, true); updateLabelTypeStats(manualRecords); } }

        function removeAllCustomFields() {
            const custom = customFields.filter(f => !['DNo', 'SoRb', 'TagId', 'Gwt'].includes(f.name));
            if (!custom.length) { toast('No custom fields to remove', 'error'); return; }
            if (!confirm('Remove all custom fields?')) return;
            customFields = customFields.filter(f => ['DNo', 'SoRb', 'TagId', 'Gwt'].includes(f.name));
            renderFieldList(); toast('All custom fields removed', 'success');
            if (manualRecords.length > 0) { generateLabels(manualRecords, true); updateLabelTypeStats(manualRecords); }
        }

        function updateFieldPreview() {
            const preview = document.getElementById('field-preview-area'); if (!preview) return;
            const active = customFields.filter(f => f.enabled);
            if (!active.length) { preview.innerHTML = '<span style="color:#999;">No fields active.</span>'; return; }
            preview.innerHTML = active.map(f => { const showLabel = (f.name !== 'SoRb' && f.name !== 'TagId'); const displayVal = showLabel ? `${f.name} : [value]` : `[value]`; return `<div style="display:flex;gap:10px;padding:2px 0;border-bottom:1px solid #f0f0f0;"><span style="font-weight:700;color:var(--gold);min-width:50px;">${f.name}</span><span style="color:#555;">${displayVal}</span><span style="color:#999;font-size:8px;margin-left:auto;">${f.enabled ? '✅' : '❌'}</span></div>`; }).join('');
        }

        function applyFieldChanges() { toast('Field changes applied.', 'success'); if (manualRecords.length > 0) { generateLabels(manualRecords, true); updateLabelTypeStats(manualRecords); } }

        // ==============================
        //  QR EDITOR
        // ==============================
        function previewQrEdits() {
            const qr1Text = document.getElementById('qr1-edit-content').value.trim() || 'Sample QR1';
            const qr2Text = document.getElementById('qr2-edit-content').value.trim() || 'Sample QR2';
            const qr1Size = parseInt(document.getElementById('qr1-edit-size').value) || 16;
            const qr2Size = parseInt(document.getElementById('qr2-edit-size').value) || 14;
            try { bwipjs.toCanvas('qr1-edit-preview', { bcid: currentBarcodeType || 'qrcode', text: qr1Text, scale: qr1Size * 1.5, monochrome: true, padding: 0, includetext: false }); document.getElementById('qr1-preview-text').textContent = qr1Text; } catch (e) { document.getElementById('qr1-preview-text').textContent = '⚠️ Error'; }
            try { bwipjs.toCanvas('qr2-edit-preview', { bcid: currentBarcodeType || 'qrcode', text: qr2Text, scale: qr2Size * 1.5, monochrome: true, padding: 0, includetext: false }); document.getElementById('qr2-preview-text').textContent = qr2Text; } catch (e) { document.getElementById('qr2-preview-text').textContent = '⚠️ Error'; }
        }

        function applyQrEdits() {
            const qr1Text = document.getElementById('qr1-edit-content').value.trim();
            const qr2Text = document.getElementById('qr2-edit-content').value.trim();
            if (qr1Text || qr2Text) {
                manualRecords.forEach(rec => { if (qr1Text) rec.sorb = qr1Text; if (qr2Text) rec.tagid = qr2Text; });
                toast('QR content updated', 'success'); renderManualTables(); updateManualStats();
                if (manualRecords.length > 0) { generateLabels(manualRecords, true); updateLabelTypeStats(manualRecords); }
            } else toast('Please enter QR content', 'error');
            previewQrEdits();
        }

        function applyQrEditsAndRegenerate() { applyQrEdits(); if (manualRecords.length > 0) switchTab('labels'); }
        function resetQrEdits() { document.getElementById('qr1-edit-content').value = ''; document.getElementById('qr2-edit-content').value = ''; document.getElementById('qr1-edit-size').value = '16'; document.getElementById('qr2-edit-size').value = '14'; previewQrEdits(); toast('QR editor reset', 'success'); }

        // ==============================
        //  BARCODE TYPE
        // ==============================
        function selectBarcodeType(type) {
            document.querySelectorAll('.barcode-type-btn').forEach(btn => btn.classList.toggle('active', btn.dataset.type === type));
            currentBarcodeType = type;
            const names = { 'qrcode': 'QR Code', 'code128': 'Code128', 'ean13': 'EAN-13', 'ean8': 'EAN-8', 'code39': 'Code39', 'datamatrix': 'Data Matrix', 'pdf417': 'PDF417', 'aztec': 'Aztec' };
            document.getElementById('barcode-type-info').innerHTML = `<strong>Current:</strong> ${names[type] || type}`;
            if (document.getElementById('panel-qreditor').classList.contains('active')) previewQrEdits();
        }

        function applyBarcodeType() { toast('Barcode type: ' + currentBarcodeType.toUpperCase(), 'success'); if (document.getElementById('panel-qreditor').classList.contains('active')) previewQrEdits(); }
        function applyBarcodeTypeAndRegenerate() { applyBarcodeType(); if (manualRecords.length > 0) { generateLabels(manualRecords, true); updateLabelTypeStats(manualRecords); switchTab('labels'); } }

        // ==============================
        //  SEARCH & GENERATE
        // ==============================
        let searchResults = [];
        function performSearchGenerate() {
            const query = document.getElementById('search-generate-input').value.toLowerCase().trim();
            const typeFilter = document.getElementById('search-generate-type').value;
            let results = manualRecords.filter(rec => {
                const type = getBarcodeType(rec.code, rec.sorb);
                if (typeFilter !== 'all' && type !== typeFilter) return false;
                if (!query) return true;
                const st = (rec.code + ' ' + rec.dno + ' ' + rec.sorb + ' ' + rec.tagid + ' ' + rec.gwt + ' ' + rec.lwt).toLowerCase();
                return st.includes(query);
            });
            searchResults = results;
            document.getElementById('search-result-count').textContent = 'Found ' + results.length + ' records';
            const tbody = document.getElementById('search-results-body');
            if (!results.length) { tbody.innerHTML = '<tr><td colspan="9" class="empty-row">No matching records found.</td></tr>'; return; }
            tbody.innerHTML = results.map(r => {
                const realIdx = manualRecords.indexOf(r);
                const type = getBarcodeType(r.code, r.sorb);
                return `<tr>
                    <td><input type="checkbox" class="row-check-search" data-idx="${realIdx}" onclick="updateSearchSelectAll()" /></td>
                    <td><strong>${r.code}</strong></td><td>${r.dno || '—'}</td>
                    <td style="font-size:9px;word-break:break-all;">${r.sorb || '—'}</td>
                    <td style="font-size:9px;word-break:break-all;">${r.tagid || '—'}</td>
                    <td>${r.gwt || '—'}</td><td>${r.lwt || '—'}</td>
                    <td><span class="badge-custom ${type}">${type.toUpperCase()}</span></td>
                    <td><button class="btn-30 btn-30-primary btn-30-sm" onclick="generateSingleFromSearch(${realIdx})">Gen</button></td>
                </tr>`;
            }).join('');
        }

        function updateSearchSelectAll() { const checks = document.querySelectorAll('.row-check-search'); const all = document.getElementById('chk-all-search'); if (all) all.checked = checks.length > 0 && [...checks].every(c => c.checked); }
        function toggleAllSearch(master) { document.querySelectorAll('.row-check-search').forEach(c => c.checked = master.checked); }
        function generateSingleFromSearch(idx) { if (idx < 0 || idx >= manualRecords.length) { toast('Record not found', 'error'); return; } const record = manualRecords[idx]; generateLabels([record], true); updateLabelTypeStats([record]); toast('Generated label for ' + record.code, 'success'); switchTab('labels'); }
        function generateFromSearch() { const checks = document.querySelectorAll('.row-check-search:checked'); const indices = [...checks].map(c => parseInt(c.dataset.idx)); if (!indices.length) { toast('Select records to generate', 'error'); return; } const records = indices.map(i => manualRecords[i]).filter(r => r); if (!records.length) { toast('No valid records selected', 'error'); return; } generateLabels(records, true); updateLabelTypeStats(records); toast('Generated ' + records.length + ' labels', 'success'); switchTab('labels'); }
        function generateAllFromSearch() { if (!searchResults.length) { toast('No search results to generate', 'error'); return; } generateLabels(searchResults, true); updateLabelTypeStats(searchResults); toast('Generated ' + searchResults.length + ' labels', 'success'); switchTab('labels'); }
        function clearSearchGenerate() { document.getElementById('search-generate-input').value = ''; document.getElementById('search-generate-type').value = 'all'; performSearchGenerate(); toast('Search cleared', 'success'); }

        // ==============================
        //  SWITCH TAB
        // ==============================
        function switchTab(tabName) {
            if (typeof window.islandOnTab === 'function') window.islandOnTab(tabName);
            document.querySelectorAll('.sidebar-menu > li').forEach(li => li.classList.remove('active'));
            const liMap = { 'mts-manual': 'navMtsManualLi', 'mts-barcode': 'navMtsBarcodeLi', 'mts-upload': 'navMtsUploadLi', 'manual': 'navManualLi', 'upload': 'navUploadLi', 'paste': 'navPasteLi', 'customize': 'navCustomizeLi', 'fields': 'navFieldsLi', 'qreditor': 'navQrEditorLi', 'barcodetype': 'navBarcodeTypeLi', 'searchgenerate': 'navSearchGenerateLi', 'labels': 'navLabelsLi', 'history': 'navHistoryLi' };
            const activeLi = document.getElementById(liMap[tabName]); if (activeLi) activeLi.classList.add('active');
            document.querySelectorAll('.view-panel').forEach(p => p.classList.remove('active'));
            const viewMap = { 'mts-manual': 'panel-mts-manual', 'mts-barcode': 'panel-mts-barcode', 'mts-upload': 'panel-mts-upload', 'manual': 'panel-manual', 'upload': 'panel-upload', 'paste': 'panel-paste', 'customize': 'panel-customize', 'fields': 'panel-fields', 'qreditor': 'panel-qreditor', 'barcodetype': 'panel-barcodetype', 'searchgenerate': 'panel-searchgenerate', 'labels': 'panel-labels', 'history': 'panel-history' };
            const activeView = document.getElementById(viewMap[tabName]); if (activeView) activeView.classList.add('active');
            if (tabName === 'labels' && manualRecords.length > 0) { generateLabels(manualRecords, true); updateLabelTypeStats(manualRecords); }
            if (tabName === 'history') renderHistoryPanel();
            if (tabName === 'mts-barcode') mtsRenderBarcodePanel();
            if (tabName === 'mts-upload') mtsRenderUploadPanel();
            if (tabName === 'manual') updateManualStats();
            if (tabName === 'fields') renderFieldList();
            if (tabName === 'qreditor') setTimeout(previewQrEdits, 200);
            if (tabName === 'searchgenerate') performSearchGenerate();
            updateBellBadge();
        }

        // ==============================
        //  DYNAMIC ISLAND
        // ==============================
        (function () {
            const island = document.getElementById('dynIsland'); if (!island) return;
            const mini = document.getElementById('islandMini'), miniIco = document.getElementById('islandMiniIcon'), miniTxt = document.getElementById('islandMiniText');
            const panel = document.getElementById('islandPanel'), ico = document.getElementById('islandIcon');
            const title = document.getElementById('islandTitle'), sub = document.getElementById('islandSub');
            const stats = document.getElementById('islandStats'), nav = document.getElementById('islandNav');
            const esc = t => String(t).replace(/[&<>"]/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch]));

            /* Sections come straight from the top-bar menu, so new menu items appear here automatically */
            const TABS = {};
            document.querySelectorAll('.sidebar-menu > li > a[data-tab]').forEach(a => {
                TABS[a.dataset.tab] = { label: a.querySelector('.menu-label').textContent.trim(), icon: a.querySelector('i').className };
            });
            nav.innerHTML = Object.keys(TABS).map(t => `<button type="button" class="island-chip" data-tab="${esc(t)}"><i class="${esc(TABS[t].icon)}"></i><span>${esc(TABS[t].label)}</span></button>`).join('');

            let currentTab = 'manual', flashTimer = null, isOpen = false;

            function fitWidth() { const w = mini.offsetWidth; if (w > 0) island.style.setProperty('--island-w', (w + 28) + 'px'); }
            if (window.ResizeObserver) new ResizeObserver(fitWidth).observe(mini);
            window.addEventListener('resize', fitWidth);

            function bump() { island.classList.remove('bump'); void island.offsetWidth; island.classList.add('bump'); }
            function setMini(label, icon) {
                miniTxt.textContent = label; miniIco.className = icon;
                mini.classList.remove('swap'); void mini.offsetWidth; mini.classList.add('swap');
                fitWidth(); bump();
            }

            function refreshPanel(info) {
                const cur = info || TABS[currentTab] || { label: '', icon: 'fa fa-circle' };
                title.textContent = cur.label; ico.className = cur.icon;
                sub.textContent = info ? 'Top bar tool' : 'You are working in this section';
                let entries = 0; try { entries = manualRecords.length; } catch (e) {}
                const nm = (document.getElementById('topbarUserName') || {}).textContent || 'Admin';
                const ini = (document.getElementById('topbarUserInitials') || {}).textContent || 'AD';
                stats.innerHTML = `<span class="island-pill"><i class="fa fa-database"></i> Manual entries <b>${entries}</b></span>` +
                                  `<span class="island-pill"><span class="island-av">${esc(ini)}</span> ${esc(nm)}</span>`;
                nav.querySelectorAll('.island-chip').forEach(ch => ch.classList.toggle('active', ch.dataset.tab === currentTab));
            }

            function openIsland() {
                if (isOpen) return; isOpen = true;
                clearTimeout(flashTimer); island.classList.remove('flashing');
                const t = TABS[currentTab]; if (t) { miniTxt.textContent = t.label; miniIco.className = t.icon; }
                refreshPanel();
                island.style.setProperty('--island-h', panel.offsetHeight + 'px');
                island.classList.add('open'); island.setAttribute('aria-expanded', 'true'); panel.setAttribute('aria-hidden', 'false');
            }
            function closeIsland(refocus) {
                if (!isOpen) return; isOpen = false;
                island.classList.remove('open'); island.setAttribute('aria-expanded', 'false'); panel.setAttribute('aria-hidden', 'true');
                if (refocus) mini.focus();
            }

            /* called by switchTab() — every top-bar menu option lands here */
            window.islandOnTab = function (tab) {
                if (!TABS[tab]) return;
                currentTab = tab; clearTimeout(flashTimer); island.classList.remove('flashing');
                setMini(TABS[tab].label, TABS[tab].icon);
                if (isOpen) refreshPanel();
            };

            /* top-bar tool buttons briefly show their name in the island */
            function flash(label, icon) {
                if (isOpen) closeIsland();
                clearTimeout(flashTimer);
                island.classList.add('flashing'); setMini(label, icon);
                flashTimer = setTimeout(() => {
                    island.classList.remove('flashing');
                    const t = TABS[currentTab]; if (t) setMini(t.label, t.icon);
                }, 2600);
            }
            [['bellBtn', 'Notifications', 'fa fa-bell-o'],
             ['themeSettingsBtn', 'Top Bar Color', 'fa fa-paint-brush']].forEach(([id, label, icon]) => {
                const b = document.getElementById(id); if (b) b.addEventListener('click', () => flash(label, icon), true);
            });

            /* ── TOAST IN THE ISLAND ──
               Width  = estimated from the number of characters (clamped between a min and max).
               Height = measured from the real wrapped text, so long messages grow taller instead of overflowing.
               Stays for 4 seconds, then shrinks back to the normal island. */
            const tEl = document.getElementById('islandToast'), tMsg = document.getElementById('islandToastMsg');
            const tBar = document.getElementById('islandToastBar'), bubble = document.getElementById('islandBubble');
            const TOAST_MS = 4000, CHAR_PX = 6.7, TOAST_CHROME = 36;   /* side padding only — the icon now lives in its own bubble */
            const BUBBLE_ROOM = 38 + 8;                                 /* bubble width + gap, needed on BOTH sides because the island stays centred */
            const TOAST_KINDS = ['success', 'error', 'gold', 'info'];
            const svgIcon = (kind, inner) => '<svg class="ti ti-' + kind + '" viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + inner + '</svg>';
            const TOAST_SVG = {
                success: svgIcon('success', '<path pathLength="1" d="M5.5 12.8l4.2 4.2 8.8-9.6"/>'),                                   /* tick draws itself */
                error:   svgIcon('error', '<path d="M7 7l10 10M17 7L7 17"/>'),                                                        /* shakes */
                gold:    svgIcon('gold', '<path fill="currentColor" stroke-width="1.6" d="M12 3.6l2.5 5.3 5.8.8-4.2 4.1 1 5.8L12 16.8l-5.1 2.8 1-5.8-4.2-4.1 5.8-.8z"/>'),
                info:    svgIcon('info', '<circle cx="12" cy="7.3" r="1.2" fill="currentColor" stroke="none"/><path d="M12 11v6.3"/>')  /* pulses once */
            };
            let toastTimer = null, leaveTimer = null, isToasting = false;

            function endToast() {
                clearTimeout(toastTimer); toastTimer = null;
                stopAutoScroll();
                if (!isToasting) return; isToasting = false;
                island.classList.remove('toasting'); tBar.classList.remove('run'); bubble.classList.remove('show');
                /* colour classes stay until the next toast so the tint/glow fade out in the right colour */
                island.classList.add('toast-leaving'); clearTimeout(leaveTimer);
                leaveTimer = setTimeout(() => island.classList.remove('toast-leaving'), 600);
            }

            /* Fit the complete message on one line; reduce font size on narrow screens instead of truncating it. */
            /* Optional line-by-line list: window.islandToast(title, type, { lines: [...], ms: 5000 }) */
            function renderToastLines(title, lines) {
                tMsg.textContent = ''; tMsg.classList.add('multi');
                const t = document.createElement('div'); t.className = 'itl-title'; t.textContent = title; tMsg.appendChild(t);
                const span = (cls, txt) => { const e = document.createElement('span'); e.className = cls; e.textContent = txt; return e; };
                const list = document.createElement('div'); list.className = 'itl-list'; tMsg.appendChild(list);
                const pair = (row, k, from, to) => { if (k) row.appendChild(span('itl-k', k)); row.appendChild(span('itl-from', from)); row.appendChild(span('itl-arrow', '\u2192')); row.appendChild(span('itl-to', to)); };
                lines.forEach((ln, i) => {
                    const row = document.createElement('div'); row.className = 'itl-row'; row.style.setProperty('--i', Math.min(i, 6));
                    if (typeof ln === 'string') { row.classList.add('itl-foot'); row.textContent = ln; tMsg.appendChild(row); return; }   /* footer lines stay fixed under the list */
                    if (ln.tag) row.appendChild(span('itl-to', ln.tag + '  '));
                    if (ln.parts) ln.parts.forEach((pt, j) => { if (j) row.appendChild(span('itl-sep', '\u00b7')); pair(row, pt.k, pt.from, pt.to); });
                    else { pair(row, ln.label, ln.from, ln.to); if (ln.note) row.appendChild(span('itl-n', ln.note)); }
                    list.appendChild(row);
                });
            }

            /* Boxed detail cards: window.islandToast(title, type, { cards: [{ sno, name, code, changed, fields: [{k, v, from?}] }], foot: 'text', ms }) */
            function renderToastCards(title, cards, foot) {
                tMsg.textContent = ''; tMsg.classList.add('multi', 'cards');
                const el = (tag, cls, txt) => { const e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; };
                tMsg.appendChild(el('div', 'itl-title', title));
                const list = el('div', 'itl-list itl-cards'); tMsg.appendChild(list);
                cards.forEach((c, i) => {
                    const card = el('div', 'itl-row itl-card' + (c.changed ? ' changed' : '')); card.style.setProperty('--i', Math.min(i, 6));
                    const head = el('div', 'ic-head');
                    head.appendChild(el('span', 'ic-sno', '#' + c.sno));
                    head.appendChild(el('span', 'ic-name', c.name));
                    if (c.code) head.appendChild(el('span', 'ic-code', c.code));
                    if (c.changed) head.appendChild(el('span', 'ic-badge', 'CHANGED'));
                    card.appendChild(head);
                    const grid = el('div', 'ic-grid');
                    c.fields.forEach(f => {
                        const box = el('div', 'ic-box' + (f.from != null ? ' chg' : ''));
                        box.appendChild(el('span', 'ic-l', f.k));
                        const v = el('span', 'ic-v');
                        if (f.from != null) { v.appendChild(el('s', '', f.from)); v.appendChild(el('span', 'ic-ar', '\u2192')); v.appendChild(document.createTextNode(f.v)); }
                        else v.textContent = f.v;
                        v.title = (f.from != null ? f.from + ' \u2192 ' : '') + f.v;
                        box.appendChild(v); grid.appendChild(box);
                    });
                    card.appendChild(grid); list.appendChild(card);
                });
                if (foot) { const f = el('div', 'itl-row itl-foot', foot); tMsg.appendChild(f); }
            }

            /* a long list slowly scrolls by itself so every line is seen within the time; touching/wheeling it stops the scroll */
            let scrollRaf = null;
            function stopAutoScroll() { if (scrollRaf) { cancelAnimationFrame(scrollRaf); scrollRaf = null; } }
            function startAutoScroll(ms) {
                stopAutoScroll();
                const list = tMsg.querySelector('.itl-list'); if (!list) return;
                const max = list.scrollHeight - list.clientHeight; if (max <= 4) return;
                const delay = 1200, dur = Math.max(1000, ms - delay - 1500), t0 = performance.now() + delay;
                list.scrollTop = 0;
                const step = now => { if (now < t0) { scrollRaf = requestAnimationFrame(step); return; } const k = Math.min(1, (now - t0) / dur); list.scrollTop = max * k; scrollRaf = k < 1 ? requestAnimationFrame(step) : null; };
                scrollRaf = requestAnimationFrame(step);
                list.addEventListener('wheel', stopAutoScroll, { once: true, passive: true });
                list.addEventListener('touchstart', stopAutoScroll, { once: true, passive: true });
            }

            function layoutToast() {
                if (tMsg.classList.contains('cards')) {   /* detail cards: fixed comfortable width, normal font, height measured from the cards */
                    const cw = Math.max(280, Math.min(440, Math.floor(window.innerWidth * 0.94) - 2 * BUBBLE_ROOM));
                    tMsg.style.fontSize = '12px';
                    island.style.setProperty('--toast-w', cw + 'px'); bubble.style.setProperty('--toast-w', cw + 'px'); tEl.style.setProperty('--toast-w', cw + 'px');
                    island.style.setProperty('--toast-h', Math.max(38, tEl.offsetHeight) + 'px');
                    return;
                }
                const msg = tMsg.textContent;
                let msgLen = msg.length;
                const listRows = tMsg.querySelectorAll('.itl-title, .itl-row');
                if (listRows.length) { msgLen = 0; listRows.forEach(r => { msgLen = Math.max(msgLen, r.textContent.length + 2); }); }
                const maxW = Math.max(120, Math.min(440, Math.floor(window.innerWidth * 0.94) - 2 * BUBBLE_ROOM));
                const minW = Math.min(180, maxW);
                const normalW = Math.ceil(msgLen * CHAR_PX + TOAST_CHROME);
                const fontSize = normalW > maxW ? Math.max(8, 12 * ((maxW - TOAST_CHROME) / Math.max(1, msgLen * CHAR_PX))) : 12;
                tMsg.style.fontSize = fontSize.toFixed(2) + 'px';
                const scaledW = Math.ceil(msgLen * CHAR_PX * (fontSize / 12) + TOAST_CHROME);
                const w = Math.max(minW, Math.min(maxW, Math.max(scaledW, normalW > maxW ? 0 : normalW)));
                island.style.setProperty('--toast-w', w + 'px');
                bubble.style.setProperty('--toast-w', w + 'px');
                tEl.style.setProperty('--toast-w', w + 'px');
                island.style.setProperty('--toast-h', Math.max(38, tEl.offsetHeight) + 'px');
            }

            window.islandToast = function (msg, type, opts) {
                if (!tEl) return;
                msg = String(msg == null ? '' : msg); type = type || '';
                if (isOpen) closeIsland();
                clearTimeout(flashTimer); island.classList.remove('flashing');
                clearTimeout(leaveTimer); island.classList.remove('toast-leaving');

                const kind = (type && TOAST_SVG[type]) ? type : 'info';
                tMsg.textContent = msg; tMsg.classList.remove('multi', 'cards');
                if (opts && opts.cards && opts.cards.length) renderToastCards(msg, opts.cards, opts.foot);
                else if (opts && opts.lines && opts.lines.length) renderToastLines(msg, opts.lines);
                const toastMs = (opts && opts.ms) || TOAST_MS;
                TOAST_KINDS.forEach(k => { island.classList.remove('toast-' + k); bubble.classList.remove('toast-' + k); });
                island.classList.add('toast-' + kind); bubble.classList.add('toast-' + kind);
                bubble.innerHTML = TOAST_SVG[kind];          /* fresh <svg> each time, so its animation replays */
                layoutToast();

                island.style.setProperty('--toast-ms', toastMs + 'ms');
                tBar.classList.remove('run'); void tBar.offsetWidth; tBar.classList.add('run');   /* restart the countdown bar */

                isToasting = true; island.classList.add('toasting'); bubble.classList.add('show');
                clearTimeout(toastTimer); toastTimer = setTimeout(endToast, toastMs);
                stopAutoScroll(); if (opts && ((opts.lines && opts.lines.length) || (opts.cards && opts.cards.length))) startAutoScroll(toastMs);
            };
            window.addEventListener('resize', () => { if (isToasting) layoutToast(); });   /* re-fit only; don't restart the timer or animations */
            bubble.addEventListener('click', endToast);

            island.addEventListener('click', e => {
                if (isToasting) { endToast(); return; }
                const chip = e.target.closest('.island-chip');
                if (chip) { switchTab(chip.dataset.tab); closeIsland(); return; }
                if (!isOpen) { openIsland(); return; }
                if (e.target.closest('.island-close') || e.target.closest('.island-head')) closeIsland();
            });
            mini.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); openIsland(); } });
            document.addEventListener('click', e => { if (isOpen && !island.contains(e.target)) closeIsland(); });
            document.addEventListener('keydown', e => { if (e.key === 'Escape' && isOpen) closeIsland(true); });
        })();


        (function() {
            const savedFont = localStorage.getItem('rkr_selected_font');
            if (savedFont) { const d = document.getElementById('barcodeFontSelector'); for (let i = 0; i < d.options.length; i++) { if (d.options[i].value === savedFont) { d.selectedIndex = i; break; } } }
            try { const saved = localStorage.getItem('rkr_custom_preset'); if (saved) { const p = JSON.parse(saved); if (document.getElementById('custom-code-font-size')) { document.getElementById('custom-code-font-size').value = p.codeFontSize || '7.0'; document.getElementById('custom-data-font-size').value = p.dataFontSize || '9.0'; document.getElementById('custom-line-gap').value = p.lineGap || '4.05'; document.getElementById('custom-data-left').value = p.dataLeft || '40.50'; document.getElementById('custom-data-top').value = p.dataTop || '2.70'; document.getElementById('custom-data-width').value = p.dataWidth || '52.0'; document.getElementById('custom-qr1-offset').value = p.qr1Offset || '11.15'; document.getElementById('custom-qr1-top').value = p.qr1Top || '3.60'; document.getElementById('custom-bg-color').value = p.bgColor || '#ffffff'; document.getElementById('custom-text-color').value = p.textColor || '#0f172a'; } } } catch (e) {}
        })();

        function updateClock() { const now = new Date(); document.getElementById('liveClock').textContent = now.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }); }
        updateClock(); setInterval(updateClock, 1000);

        // ==============================
        //  MODAL
        // ==============================
        function __resetDetailModalWidth() { const card = document.querySelector('#detailModal .detail-card'); if (card) { card.style.maxWidth = '380px'; card.style.width = '90%'; } }

        function showDetail(title, content) {
            document.getElementById('modalTitle').innerHTML = `<i class="fa fa-info-circle"></i> ${title}`;
            document.getElementById('modalBody').innerHTML = content;
            document.getElementById('detailModal').style.display = 'flex';
        }
        document.getElementById('closeModalBtn').addEventListener('click', () => { document.getElementById('detailModal').style.display = 'none'; __resetDetailModalWidth(); });
        window.addEventListener('click', e => { if (e.target === document.getElementById('detailModal')) { document.getElementById('detailModal').style.display = 'none'; __resetDetailModalWidth(); } });

        // ==============================
        //  BACK TO TOP
        // ==============================
        const backToTopBtn = document.getElementById('backToTop');
        const contentWrap = document.getElementById('contentWrapper');
        if (contentWrap) { contentWrap.addEventListener('scroll', () => backToTopBtn.classList.toggle('show', contentWrap.scrollTop > 300)); backToTopBtn.addEventListener('click', () => contentWrap.scrollTo({ top: 0, behavior: 'smooth' })); }

        // ==============================
        //  COPY/EXPORT
        // ==============================
        function getOutputAsCsv(data) {
            if (!data || !data.length) return '';
            const headers = Object.keys(data[0]); const lines = [headers.join('\t')];
            for (const row of data) { const vals = headers.map(h => { let v = row[h] !== undefined && row[h] !== null ? row[h] : ''; if (typeof v === 'string' && (v.includes('\t') || v.includes('\n') || v.includes('"'))) v = '"' + v.replace(/"/g, '""') + '"'; return String(v); }); lines.push(vals.join('\t')); }
            return lines.join('\n');
        }

        function copyTableToClipboard(data) {
            const tsv = getOutputAsCsv(data);
            navigator.clipboard.writeText(tsv).then(() => toast('✅ Table copied (Calibri-ready tab-separated)!', 'success')).catch(() => { const text = data.map(row => Object.values(row).join('\t')).join('\n'); navigator.clipboard.writeText(text).then(() => toast('✅ Table copied!', 'success')).catch(() => toast('❌ Could not copy.', 'error')); });
        }

        // ==============================
        //  MALABAR TAG SUITE
        // ==============================
        window.mtsRawRows = []; window.mtsGroupsOrder = []; window.mtsFinalRecords = [];
        window.mtsManualOutputRows = []; window.mtsSummaryRows = []; window.mtsBarcodeRows = []; window.mtsUploadRows = [];

        function mtsGroupKey(product) { const p = (product || '').toString().trim().toUpperCase(); if (p.indexOf('STUD') !== -1 || p.indexOf('JUMUKKA') !== -1) return 'STUD'; if (p === 'CHAIN PENDANT' || p === 'NECKLACE' || p === 'NECKLACE SET') return 'NECKLACE'; return p; }
        function mtsCategoryLabel(product) { const p = (product || '').toString().trim().toUpperCase(); if (p.indexOf('STUD') !== -1 || p.indexOf('JUMUKKA') !== -1) return 'GOLD STUD'; if (p === 'PENDANT') return 'GOLD PENDANT'; if (p === 'RING') return 'GOLD RING'; if (p === 'BRACELET') return 'GOLD BRACELET'; if (p === 'CHAIN PENDANT') return 'GOLD CHAIN PENDANT'; if (p === 'NECKLACE' || p === 'NECKLACE SET') return 'GOLD NECKLACE'; if (p === 'BANGLE') return 'GOLD BANGLE'; if (p === 'CD') return 'GOLD CD'; if (p === 'ESO') return 'GOLD ESO'; return 'GOLD ' + p; }
        function mtsCodeNum(code) { const m = (code || '').toString().match(/(\d+)/); return m ? parseInt(m[0], 10) : 0; }
        function mtsNum(v) { const n = parseFloat(v); return isNaN(n) ? 0 : n; }
        /* shows the weight exactly as entered (3 decimals, or 4 when entered with 4) so every total adds the same numbers */
        function mtsShow(v) { const n = mtsNum(v); const s = String(+n.toFixed(4)); const d = s.split('.')[1] || ''; return d.length <= 3 ? n.toFixed(3) : s; }

        /* space-separated paste: a product name with spaces (e.g. MIX ORNAMENTS) is joined back into ONE column so Gwt/Lwt stay in place */
        function mtsJoinProductParts(parts) {
            if (parts.length <= 9) return parts;
            const extra = parts.length - 9;
            return parts.slice(0, 4).concat([parts.slice(4, 5 + extra).join(' ')], parts.slice(5 + extra));
        }

        function mtsParseRaw(text) {
            const lines = text.split(/\r?\n/).map(l => l.trim().replace(/(\d) *, *(\d)/g, '$1,$2')).filter(l => l.length > 0);
            const rows = [];
            lines.forEach(line => {
                let parts = line.split('\t'); let viaSpace = false;
                if (parts.length < 9) { parts = line.split(/\s{2,}/); viaSpace = true; }
                if (parts.length < 9) parts = line.split(/\s+/);
                parts = parts.map(p => p.trim());
                if (viaSpace) parts = mtsJoinProductParts(parts);
                if (parts.length < 9) return;
                rows.push({ sno: parts[0], orderno: parts[1], gc: parts[2], design: parts[3], product: parts[4], code: parts[5], sorb: parts[6], gwt: parts[7], lwt: parts[8], tagid: '' });
            });
            /* MIX ORNAMENTS: code runs MX001, MX002 ...; Gwt like "1.825,1.825" = x2 (a pair sharing one Tag ID, like STUD) */
            /* any product (except STUD, which pairs its own rows): Gwt "a,b" = pair -> ONE Tag ID, Gwt = a+b */
            rows.forEach(r => {
                if (mtsGroupKey(r.product) === 'STUD') return;
                const g = String(r.gwt).split(',').map(x => x.trim()).filter(x => x !== '');
                if (g.length === 2 && g.every(x => !isNaN(parseFloat(x)))) { r.pair = g; r.gwt = String(+(parseFloat(g[0]) + parseFloat(g[1])).toFixed(4)); }
            });
            /* MIX ORNAMENTS, line by line: two consecutive lines with the SAME Gwt (e.g. 1.656 / 1.656) = a pair like STUD -> ONE row, ONE Tag ID, Gwt = x2 */
            const isMix = r => /MIX/i.test(r.product || '');
            const merged = [];
            for (let i = 0; i < rows.length; i++) {
                const r = rows[i], n = rows[i + 1];
                if (n && isMix(r) && isMix(n) && !r.pair && !n.pair && mtsNum(r.gwt) > 0 && mtsNum(r.gwt) === mtsNum(n.gwt)) {
                    r.pair = [String(r.gwt), String(n.gwt)]; r.gwt = String(+(mtsNum(r.gwt) + mtsNum(n.gwt)).toFixed(4)); merged.push(r); i++;
                } else merged.push(r);
            }
            rows.splice(0, rows.length, ...merged);
            /* MIX ORNAMENTS code runs MX001, MX002 ... */
            let mx = 0;
            rows.forEach(r => { if (isMix(r)) { mx++; r.code = 'MX' + String(mx).padStart(3, '0'); } });
            return rows;
        }

        function loadMtsManualSample() {
            const rows = [
            '1\t1807269303\tOCMEP204729\t117994\tBANGLE\tB001\t5308ESO2700239-069\t11.571\t2.609',
            '2\t1807269303\tOOOPA206642\t113905\tBANGLE\tB002\t5529SO2700116-003\t11.112\t0',
            '3\t1807269303\tOOOSA205230\t65379\tBRACELET\tBR001\t5113SO2700185-001\t12.464\t0.522',
            '4\t1807269303\tOOOPA206791\t96475ON\tNECKLACE\tCP001\t1312RB2700500-144\t7.602\t0',
            '5\t1807269303\tOOOPA206791\t96475ON\tNECKLACE\tCP002\t1312RB2700500-144\t8\t0',
            '6\t1807269303\tOOOPA206791\t96475ON\tNECKLACE\tCP003\t1312RB2700500-144\t7.852\t0',
            '7\t1807269303\tOOOPA206791\t96475ON\tNECKLACE\tCP004\t1312RB2700500-144\t7.893\t0',
            '8\t1807269303\tOOOPA206791\t96475ON\tNECKLACE\tCP005\t1312RB2700500-144\t7.882\t0',
            '9\t1807269303\tOOOPA206791\t96475ON\tNECKLACE\tCP006\t1312RB2700500-144\t7.669\t0',
            '10\t1807269303\tOCMOS205839\t120992ON\tNECKLACE\tN001\t5300SO2700400-001\t10.585\t0.296',
            '11\t1807269303\tOCMOS204722\t120671ON\tNECKLACE\tN002\t5110SO2700219-019\t15.437\t0.138',
            '12\t1807269303\tOCMOS204722\t120671ON\tNECKLACE\tN003\t5127SO2700245-020\t15.446\t0.138',
            '13\t1807269303\tOCMOS204722\t120673ON\tNECKLACE\tN004\t5127SO2700245-019\t13.646\t0.057',
            '14\t1807269303\tOCMOS205994\t120673ON\tNECKLACE\tN005\t5016SO2700338-044\t14.962\t0.057',
            '15\t1807269303\tOTESO206239\t99669\tPENDANT\tP001\t1105ARB2701015-013\t5.15\t0.42',
            '16\t1807269303\tOTESO206240\t99669\tPENDANT\tP002\t1105ARB2701015-013\t5.106\t0.42',
            '17\t1807269303\tOTESO206237\t99669\tPENDANT\tP003\t1105ARB2701015-013\t5.22\t0.42',
            '18\t1807269303\tOTESO206241\t99669\tPENDANT\tP004\t1105ARB2701015-013\t5.185\t0.42',
            '19\t1807269303\tOOESA204716\t98703\tRING\tR001\t5203SO2700213-040\t6.032\t0.048',
            '20\t1807269303\tOCMOS204909\t101001\tRING\tR003\t5300SO2700364-185\t7.323\t0.306',
            '21\t1807269303\tOOESA205998\t119193\tRING\tR003\t5131SO2700212-013\t10.191\t0.258',
            '22\t1807269303\tOOESA205998\t119194A\tRING\tR004\t5144SO2700233-022\t10.144\t0.563',
            '23\t1807269303\tOOESA205998\t119195A\tRING\tR005\t5131SO2700212-012\t8.203\t0.189',
            '24\t1807269303\tROOSA205210\t96099OS\tSTUD\tS001\t5600CO2700220-001\t1.946\t0.084',
            '25\t1807269303\tROOSA205210\t96099OS\tSTUD\tS002\t5600CO2700220-001\t1.946\t0.084',
            '26\t1807269303\tRCMOS206285\t121304OS\tSTUD\tS003\t1304RB2700904-133\t2.199\t0.16',
            '27\t1807269303\tRCMOS206285\t121304OS\tSTUD\tS004\t1304RB2700904-133\t2.199\t0.16',
            '28\t1807269303\tRCMOS206258\t119464\tSTUD\tS005\t1105ARB2700859-133\t2.1005\t0.036',
            '29\t1807269303\tRCMOS206258\t119464\tSTUD\tS006\t1105ARB2700859-133\t2.1005\t0.036',
            '30\t1807269303\tOOOPA206793\t103063\tSTUD\tS007\t1105ARB2701025-004\t1.7975\t0',
            '31\t1807269303\tOOOPA206793\t103063\tSTUD\tS008\t1105ARB2701025-004\t1.7975\t0',
            '32\t1807269303\tOOOPA206793\t103063\tSTUD\tS009\t1105ARB2701025-004\t1.823\t0',
            '33\t1807269303\tOOOPA206793\t103063\tSTUD\tS010\t1105ARB2701025-004\t1.823\t0',
            '34\t1807269303\tOOOPA206793\t103063\tSTUD\tS011\t1105ARB2701025-004\t1.8285\t0',
            '35\t1807269303\tOOOPA206793\t103063\tSTUD\tS012\t1105ARB2701025-004\t1.8285\t0',
            '36\t1807269303\tOOOPA206793\t103063\tSTUD\tS013\t1105ARB2701025-004\t1.828\t0',
            '37\t1807269303\tOOOPA206793\t103063\tSTUD\tS014\t1105ARB2701025-004\t1.828\t0',
            '38\t1807269303\tOOOPA206793\t103063\tSTUD\tS015\t1105ARB2701025-004\t1.8265\t0',
            '39\t1807269303\tOOOPA206793\t103063\tSTUD\tS016\t1105ARB2701025-004\t1.8265\t0',
            '40\t1807269303\tRCMOS206284\t122275\tSTUD\tS017\t1105ARB2700856-076\t2.515\t0.075',
            '41\t1807269303\tRCMOS206284\t122275\tSTUD\tS018\t1105ARB2700856-076\t2.515\t0.075',
            '42\t1807269303\tROOPA207694\t96972\tSTUD\tS019\t1307RB2700534-089\t1.471\t0',
            '43\t1807269303\tROOPA207694\t96972\tSTUD\tS020\t1307RB2700534-089\t1.471\t0',
            '44\t1807269303\tOOOSA206639\t92874\tSTUD\tS021\t1105ARB2701017-068\t3.036\t0.257',
            '45\t1807269303\tOOOSA206639\t92874\tSTUD\tS022\t1105ARB2701017-068\t3.036\t0.257',
            '46\t1807269303\tOOOSA206639\t92874\tSTUD\tS023\t1105ARB2701017-068\t2.9965\t0.257',
            '47\t1807269303\tOOOSA206639\t92874\tSTUD\tS024\t1105ARB2701017-068\t2.9965\t0.257'
            ];
            document.getElementById('mtsManualRaw').value = rows.join('\n'); mtsLockParseBtn();
            toast('Sample data loaded (' + rows.length + ' rows). Click Parse Data.', 'success');
        }

        // Sample Tag IDs for Step 2 — one list per product group (STUD = one per pair)
        const MTS_SAMPLE_TAGIDS = {
            BANGLE: ['253636P233', '253636P234'],
            BRACELET: ['253636P235'],
            NECKLACE: ['253636P236', '253636P237', '253636P238', '253636P239', '253636P240', '253636P241', '253636P242', '253636P243', '253636P244', '253636P245', '253636P246'],
            PENDANT: ['253636P247', '253636P248', '253636P249', '253636P250'],
            RING: ['253636P251', '253636P252', '253636P253', '253636P254', '253636P255'],
            STUD: ['253636P256', '253636P257', '253636P258', '253636P259', '253636P260', '253636P261', '253636P262', '253636P263', '253636P264', '253636P265', '253636P266', '253636P267']
        };

        function loadMtsManualSampleTags() {
            const boxes = document.querySelectorAll('.mts-tagid-box');
            if (!boxes.length) { toast('Parse the data first, then load sample Tag IDs.', 'error'); return; }
            let filled = 0;
            boxes.forEach(box => {
                const list = MTS_SAMPLE_TAGIDS[box.dataset.group];
                if (!list) return;
                const need = parseInt(box.dataset.count, 10);
                box.value = list.slice(0, need).join('\n');
                mtsTagBoxLiveCheck(box);
                filled++;
            });
            if (filled) toast('Sample Tag IDs filled for ' + filled + ' product(s). Click Confirm, then Generate.', 'success');
            else toast('No sample Tag IDs match these products.', 'error');
        }

        // ---- Tag ID Excel upload (template: PRODUCT NAME / TAG ID column pairs) + Balance TagID download ----
        window.mtsTagBlocks = [];      // [{name, group, tags:[...]}] exactly as in the uploaded template
        window.mtsTagUsedSnap = null;  // Set of tag ids currently placed in the Step 2 boxes

        function mtsTagSnapshotUsed() {
            const used = new Set();
            document.querySelectorAll('.mts-tagid-box').forEach(b => b.value.split(/\r?\n/).forEach(l => { l = l.trim(); if (l) used.add(l.toLowerCase()); }));
            window.mtsTagUsedSnap = used;
            return used;
        }

        function mtsTagParseTemplate(aoa) {
            const blocks = [];
            if (!aoa.length) return blocks;
            const hdr = aoa[0].map(h => (h == null ? '' : String(h)).trim().toUpperCase());
            for (let c = 0; c < hdr.length - 1; c++) {
                if (/PRODUCT/.test(hdr[c]) && /TAG/.test(hdr[c + 1])) {
                    const tags = []; let name = '';
                    for (let r = 1; r < aoa.length; r++) {
                        const row = aoa[r] || [];
                        const t = row[c + 1] == null ? '' : String(row[c + 1]).trim();
                        const n = row[c] == null ? '' : String(row[c]).trim();
                        if (!t) continue;
                        if (!name && n) name = n;
                        tags.push(t);
                    }
                    if (tags.length) blocks.push({ name: name || 'PRODUCT', group: mtsGroupKey(name), tags: tags });
                    c++;
                }
            }
            return blocks;
        }

        function mtsTagExcelUpload(input) {
            const file = input.files && input.files[0]; if (!file) return;
            if (!document.querySelectorAll('.mts-tagid-box').length) { toast('Parse the data first (Step 1), then upload the Tag ID Excel.', 'error'); input.value = ''; return; }
            const reader = new FileReader();
            reader.onload = function (ev) {
                try {
                    const wb = XLSX.read(new Uint8Array(ev.target.result), { type: 'array' });
                    const aoa = XLSX.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]], { header: 1, defval: '', raw: false });
                    const blocks = mtsTagParseTemplate(aoa);
                    if (!blocks.length) { toast('No PRODUCT NAME / TAG ID columns found in this Excel.', 'error'); return; }
                    window.mtsTagBlocks = blocks;
                    mtsTagFillBoxes();
                } catch (e) { toast('Could not read Excel: ' + e.message, 'error'); }
                input.value = '';
            };
            reader.readAsArrayBuffer(file);
        }

        function mtsTagIsMix(g) { return /MIX/i.test(g || ''); }

        // Popup: which product's Tag IDs should a MIX ORNAMENTS group use? (list comes from the uploaded Excel)
        function mtsTagAskMixProduct(group, pieces, pool, done) {
            const opts = []; const seen = {};
            window.mtsTagBlocks.forEach(b => { if (seen[b.group]) return; seen[b.group] = 1; opts.push({ group: b.group, name: b.name, left: (pool[b.group] || []).length }); });
            const ov = document.createElement('div');
            ov.style.cssText = 'position:fixed;inset:0;background:rgba(0,0,0,.5);z-index:99999;display:flex;align-items:center;justify-content:center;padding:12px;';
            ov.innerHTML = '<div style="background:#fff;border-radius:6px;max-width:380px;width:100%;padding:16px;box-shadow:0 6px 24px rgba(0,0,0,.35);font-family:inherit;">' +
                '<div style="font-size:14px;font-weight:700;margin-bottom:4px;"><i class="fa fa-question-circle"></i> ' + group + '</div>' +
                '<div style="font-size:12px;color:#555;margin-bottom:10px;">Mixed ornaments found (' + pieces + ' pcs). Which product\'s Tag IDs do you want to use?</div>' +
                '<div id="mtsMixOpts" style="max-height:260px;overflow:auto;border:1px solid #ddd;border-radius:4px;">' +
                opts.map((o, i) => '<label style="display:flex;align-items:center;gap:8px;padding:8px 10px;border-bottom:1px solid #eee;cursor:pointer;font-size:12px;"><input type="radio" name="mtsMixPick" value="' + i + '"> <b>' + o.name + '</b> <span style="margin-left:auto;color:#777;">' + o.left + ' tag IDs left</span></label>').join('') +
                '</div><div style="display:flex;gap:8px;justify-content:flex-end;margin-top:12px;">' +
                '<button type="button" class="btn-30 btn-30-outline btn-30-sm" id="mtsMixCancel">Skip</button>' +
                '<button type="button" class="btn-30 btn-30-success btn-30-sm" id="mtsMixOk" disabled>Use these Tag IDs</button></div></div>';
            document.body.appendChild(ov);
            const ok = ov.querySelector('#mtsMixOk'); let pick = -1;
            ov.querySelectorAll('input[name=mtsMixPick]').forEach(r => r.addEventListener('change', () => { pick = parseInt(r.value, 10); ok.disabled = false; }));
            ok.onclick = () => { ov.remove(); done(opts[pick].group, opts[pick].name); };
            ov.querySelector('#mtsMixCancel').onclick = () => { ov.remove(); done(null, null); };
        }

        function mtsTagFillBoxes() {
            mtsSetTagsConfirmed(false);
            const boxes = Array.from(document.querySelectorAll('.mts-tagid-box'));
            const pool = {};   // group -> remaining tags, in template order
            window.mtsTagBlocks.forEach(b => { (pool[b.group] = pool[b.group] || []).push(...b.tags); });
            const short = [], missing = [], mixed = []; let filled = 0;
            const mixBoxes = [];
            function fillBox(box, g) {
                const need = parseInt(box.dataset.count, 10); const list = pool[g];
                if (!list || !list.length) { missing.push(box.dataset.group); box.value = ''; mtsTagBoxLiveCheck(box); return; }
                const take = list.splice(0, need);
                box.value = take.join('\n');
                mtsTagBoxLiveCheck(box);
                if (take.length < need) short.push(box.dataset.group + ' (' + take.length + '/' + need + ')');
                filled++;
            }
            // normal products first (so MIX takes only what is left of the product you pick)
            boxes.forEach(box => {
                const g = box.dataset.group;
                if (!pool[g] && mtsTagIsMix(g)) { mixBoxes.push(box); return; }
                fillBox(box, g);
            });
            function finish() {
                window.mtsBalanceDownloaded = false;
                mtsTagSnapshotUsed();
                const used = window.mtsTagUsedSnap; let bal = 0;
                window.mtsTagBlocks.forEach(b => b.tags.forEach(t => { if (!used.has(t.toLowerCase())) bal++; }));
                const info = document.getElementById('mtsTagExcelInfo');
                if (info) { info.style.display = 'block'; info.innerHTML = '<i class="fa fa-file-excel-o"></i> Tag ID Excel loaded — filled <b>' + filled + '</b> product(s)' + (mixed.length ? ' (' + mixed.join(', ') + ')' : '') + '; balance Tag IDs left: <b>' + bal + '</b>. Check the product-wise boxes below, then click <b>Confirm</b>, and then <b>Generate</b>.'; }
                if (missing.length) toast('No Tag IDs in Excel for: ' + missing.join(', '), 'error');
                else if (short.length) toast('Not enough Tag IDs for: ' + short.join(', '), 'error');
                else toast('Tag IDs filled from Excel for ' + filled + ' product(s). Check the boxes, then click Confirm and Generate.', 'success');
                /* Check Product TagIDs no longer opens or prints by itself - it opens only when its button is clicked */
                /* upload complete: ask whether to download the balance Tag IDs (OK = download, Cancel = use the button later) */
                if (bal > 0) setTimeout(function () { if (confirm('Tag ID upload completed.\n\nDo you want to download the Balance Tag IDs file?')) mtsDownloadBalanceTagId(); }, 150);
            }
            (function nextMix(i) {
                if (i >= mixBoxes.length) { finish(); return; }
                const box = mixBoxes[i];
                mtsTagAskMixProduct(box.dataset.group, box.dataset.count, pool, function (grp, name) {
                    if (grp) { fillBox(box, grp); mixed.push(box.dataset.group + ' → ' + name); }
                    else { missing.push(box.dataset.group); box.value = ''; mtsTagBoxLiveCheck(box); }
                    nextMix(i + 1);
                });
            })(0);
        }

        // ---- Check Tag ID: read-only, product-wise count of Tag IDs left (after raw data pasted + Tag ID Excel uploaded) ----
        function mtsCheckTagIdLeft(auto) {
    if (!window.mtsRawRows || !window.mtsRawRows.length) { toast('Paste the raw data and click Parse Data first.', 'error'); return; }
    if (!window.mtsTagBlocks || !window.mtsTagBlocks.length) { toast('Upload the Tag ID Excel first.', 'error'); return; }
    const used = mtsTagSnapshotUsed();
    const rows = []; const idx = {};
    window.mtsTagBlocks.forEach(b => {
        const key = b.group;
        if (!(key in idx)) { idx[key] = rows.length; rows.push({ name: b.name, total: 0, used: 0, leftTags: [], usedTags: [] }); }
        const r = rows[idx[key]];
        (b.tags || []).forEach(t => {
            r.total++;
            if (used.has(String(t).toLowerCase())) { r.used++; r.usedTags.push(t); }
            else r.leftTags.push(t);
        });
    });
    const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;');
    const rangeOf = list => list.length ? (list.length === 1 ? esc(list[0]) : esc(list[0]) + ' &rarr; ' + esc(list[list.length - 1])) : '—';
    let tTotal = 0, tUsed = 0, tLeft = 0;
    const body = rows.map((r, i) => {
        const left = r.leftTags.length; tTotal += r.total; tUsed += r.used; tLeft += left;
        return '<tr><td>' + (i + 1) + '</td>' +
            '<td style="text-align:left;"><b>' + esc(r.name) + '</b></td>' +
            '<td>' + r.total + '</td>' +
            '<td>' + r.used + '</td>' +
            '<td style="font-weight:700;color:' + (left ? '#00a65a' : '#dd4b39') + ';">' + left + '</td>' +
            '<td style="text-align:left;font-size:10px;">' + rangeOf(r.leftTags) + '</td>' +
            '<td style="text-align:left;font-size:10px;">' + rangeOf(r.usedTags) + '</td></tr>';
    }).join('');
    const stamp = new Date().toLocaleString();
    const headers = ['S.NO', 'PRODUCT', 'TOTAL IN EXCEL', 'USED NOW', 'LEFT', 'LEFT TAG ID RANGE', 'USED TAG ID RANGE'];
    const cell = 'style="border:1px solid #333;padding:4px 6px;"';
    const table = '<table id="mtsCheckTagTable" style="width:100%;border-collapse:collapse;font-size:12px;text-align:center;">' +
        '<thead><tr style="background:#f1f1f1;">' +
        headers.map((h, i) => '<th style="border:1px solid #333;padding:5px;' + (i === 1 || i >= 5 ? 'text-align:left;' : '') + '">' + h + '</th>').join('') +
        '</tr></thead>' +
        '<tbody>' + body.replace(/<td(?![^>]*border)/g, '<td ' + cell) + '</tbody>' +
        '<tfoot><tr style="background:#f9f3e3;font-weight:700;">' +
        '<td colspan="2" style="border:1px solid #333;padding:5px;text-align:right;">TOTAL</td>' +
        '<td style="border:1px solid #333;">' + tTotal + '</td>' +
        '<td style="border:1px solid #333;">' + tUsed + '</td>' +
        '<td style="border:1px solid #333;">' + tLeft + '</td>' +
        '<td style="border:1px solid #333;"></td>' +
        '<td style="border:1px solid #333;"></td>' +
        '</tr></tfoot></table>';

    const old = document.getElementById('mtsCheckTagOverlay'); if (old) old.remove();
    const ov = document.createElement('div'); ov.id = 'mtsCheckTagOverlay';
    ov.style.cssText = 'position:fixed;inset:0;background:rgba(0,0,0,.5);z-index:99999;display:flex;align-items:center;justify-content:center;padding:12px;';
    ov.innerHTML = '<div style="background:#fff;border-radius:6px;max-width:820px;width:100%;max-height:90vh;overflow:auto;padding:16px;box-shadow:0 6px 24px rgba(0,0,0,.35);font-family:inherit;">' +
        '<div style="font-size:14px;font-weight:700;margin-bottom:2px;"><i class="fa fa-search"></i> Tag ID Check — Left Product Wise</div>' +
        '<div style="font-size:11px;color:#777;margin-bottom:10px;">' + esc(stamp) + ' &bull; Tag IDs left in the uploaded Excel after this raw data.</div>' +
        '<div id="mtsCheckTagPrintArea" style="overflow:auto;">' + table + '</div>' +
        '<div style="display:flex;gap:8px;justify-content:flex-end;margin-top:12px;">' +
        '<button type="button" class="btn-30 btn-30-outline btn-30-sm" id="mtsCheckTagClose">Close</button>' +
        '<button type="button" class="btn-30 btn-30-primary btn-30-sm" id="mtsCheckTagPrint">Print</button></div></div>';
    document.body.appendChild(ov);
    ov.querySelector('#mtsCheckTagClose').onclick = () => ov.remove();
    ov.addEventListener('click', e => { if (e.target === ov) ov.remove(); });
    ov.querySelector('#mtsCheckTagPrint').onclick = () => {
        const w = window.open('', '_blank', 'width=800,height=600');
        if (!w) { toast('Allow pop-ups to print.', 'error'); return; }
        w.document.write('<html><head><title>Tag ID Check</title></head><body style="font-family:Arial,sans-serif;padding:16px;"><h3 style="margin:0 0 4px;">Tag ID Check — Left Product Wise</h3><div style="font-size:11px;color:#555;margin-bottom:10px;">' + esc(stamp) + '</div>' + ov.querySelector('#mtsCheckTagPrintArea').innerHTML + '</body></html>');
        w.document.close(); w.focus(); setTimeout(() => { w.print(); }, 300);
    };
    if (rows.some(r => r.leftTags.length === 0)) toast('Some products have no Tag IDs left.', 'error');
    /* auto = true only when called right after the Tag ID Excel upload: print the report without any click */
    if (auto === true) {
        try {
            const fr = document.createElement('iframe');
            fr.style.cssText = 'position:fixed;right:0;bottom:0;width:0;height:0;border:0;';
            document.body.appendChild(fr);
            const d = fr.contentWindow.document;
            d.open();
            d.write('<html><head><title>Tag ID Check</title></head><body style="font-family:Arial,sans-serif;padding:16px;"><h3 style="margin:0 0 4px;">Tag ID Check — Left Product Wise</h3><div style="font-size:11px;color:#555;margin-bottom:10px;">' + esc(stamp) + '</div>' + ov.querySelector('#mtsCheckTagPrintArea').innerHTML + '</body></html>');
            d.close();
            setTimeout(function () { try { fr.contentWindow.focus(); fr.contentWindow.print(); } catch (e) {} setTimeout(function () { fr.remove(); }, 2000); }, 400);
        } catch (e) { console.error(e); }
    }
}
window.mtsCheckTagIdLeft = mtsCheckTagIdLeft;

        window.mtsBalanceDownloaded = false;
        window.mtsTagsConfirmed = false;
        function mtsSetTagsConfirmed(on) {
            window.mtsTagsConfirmed = !!on;
            const g = document.getElementById('mtsGenerateBtn'), c = document.getElementById('mtsConfirmBtn');
            if (g) { g.disabled = !on; g.style.opacity = on ? '' : '.5'; g.style.cursor = on ? '' : 'not-allowed'; g.title = on ? 'Generate the records' : 'Click Confirm first'; }
            if (c) c.innerHTML = on ? '<i class="fa fa-check-circle"></i> Confirmed' : '<i class="fa fa-check"></i> Confirm';
        }
        window.mtsSetTagsConfirmed = mtsSetTagsConfirmed;

        /* Confirm: only checks the product boxes (nothing is generated, nothing is opened) */
        function mtsConfirmTags() {
            if (!window.mtsTagBlocks || !window.mtsTagBlocks.length) { toast('Please upload the Tag ID Excel first.', 'error'); return; }
            const boxes = Array.from(document.querySelectorAll('.mts-tagid-box'));
            if (!boxes.length) { toast('Parse the data first.', 'error'); return; }
            const bad = boxes.filter(b => !mtsTagBoxLiveCheck(b));
            if (bad.length) { mtsSetTagsConfirmed(false); toast('Tag ID count mismatch for: ' + bad.map(b => b.dataset.group).join(', '), 'error'); return; }
            mtsSetTagsConfirmed(true);
            toast('Tag IDs confirmed. Now click Generate.', 'success');
        }
        window.mtsConfirmTags = mtsConfirmTags;

        /* Generate: works only after Confirm; builds the records and stays on this page */
        function mtsApplyTagsGuard() {
            if (!window.mtsTagBlocks || !window.mtsTagBlocks.length) { toast('Please upload the Tag ID Excel first.', 'error'); return; }
            if (!window.mtsTagsConfirmed) { toast('Please click Confirm first.', 'error'); return; }
            window.mtsManualBuildOutput();
        }

        function mtsDownloadTagTemplate() {
            const names = ['NECKLACE', 'RING', 'STUD', 'PENDANT', 'BANGLE', 'BRACELET'];
            const hdr = [], row = [];
            names.forEach((n, i) => { hdr.push('PRODUCT NAME', 'TAG ID'); row.push(n, ''); if (i < names.length - 1) { hdr.push(''); row.push(''); } });
            try {
                const ws = XLSX.utils.aoa_to_sheet([hdr, row]);
                ws['!cols'] = hdr.map(h => ({ wch: h === '' ? 4 : 18 }));
                const wb = XLSX.utils.book_new();
                XLSX.utils.book_append_sheet(wb, ws, 'Sheet1');
                XLSX.writeFile(wb, 'TAG ID TEMPLATE.xlsx');
                toast('TAG ID TEMPLATE.xlsx downloaded. Fill the TAG ID columns and upload it.', 'success');
            } catch (e) { toast('Export failed: ' + e.message, 'error'); }
        }

        function mtsDownloadBalanceTagId() {
            if (!window.mtsTagBlocks || !window.mtsTagBlocks.length) { toast('Upload the Tag ID Excel first.', 'error'); return; }
            const used = mtsTagSnapshotUsed();
            const cols = window.mtsTagBlocks.map(b => ({ name: b.name, tags: b.tags.filter(t => !used.has(t.toLowerCase())) }));
            const maxLen = Math.max.apply(null, cols.map(c => c.tags.length).concat([0]));
            if (maxLen === 0) { toast('No balance Tag IDs left — all were used.', 'error'); return; }
            const aoa = []; const hdr = [];
            cols.forEach((c, i) => { hdr.push('PRODUCT NAME', 'TAG ID'); if (i < cols.length - 1) hdr.push(''); });
            aoa.push(hdr);
            for (let r = 0; r < maxLen; r++) {
                const row = [];
                cols.forEach((c, i) => { row.push(r < c.tags.length ? c.name : '', r < c.tags.length ? c.tags[r] : ''); if (i < cols.length - 1) row.push(''); });
                aoa.push(row);
            }
            try {
                const ws = XLSX.utils.aoa_to_sheet(aoa);
                ws['!cols'] = hdr.map((h, i) => ({ wch: h === '' ? 4 : 18 }));
                const wb = XLSX.utils.book_new();
                XLSX.utils.book_append_sheet(wb, ws, 'Sheet1');
                const uname = ((document.getElementById('topbarUserName') || {}).textContent || 'User').replace(/[\\/:*?"<>|\s]/g, '') || 'User';
                const _d = new Date(), _p = n => String(n).padStart(2, '0');
                const _stamp = _d.getFullYear() + '-' + _p(_d.getMonth() + 1) + '-' + _p(_d.getDate());
                const _fname = 'BalanceTagIds-' + uname + '-' + _stamp + '.xlsx';
                XLSX.writeFile(wb, _fname);
                window.mtsBalanceDownloaded = true;
                toast(_fname + ' downloaded (' + cols.map(c => c.name + ': ' + c.tags.length).join(', ') + ').', 'success');
            } catch (e) { toast('Export failed: ' + e.message, 'error'); }
        }

        document.addEventListener('input', function (e) { if (e.target && e.target.classList && e.target.classList.contains('mts-tagid-box')) if (window.mtsTagBlocks && window.mtsTagBlocks.length) window.mtsBalanceDownloaded = false; mtsTagSnapshotUsed(); });

        // ---- Manual Records: Change Product Series / Product Name / S.No (works on pasted text only; Gwt & Lwt untouched) ----
        const MTS_SERIES_MAP = { MX: 'MX', S: 'S', JU: 'S', N: 'N', LG: 'N', CP: 'N', NS: 'N', BR: 'BR', P: 'P', M: 'P', B: 'B', R: 'R' };
        const MTS_PRODUCT_RENAME = { 'MUGAPPU': 'PENDANT', 'JUMUKKAS': 'STUD', 'LONG': 'NECKLACE', 'LONG CHAIN': 'NECKLACE', 'LONG CHAIN PENDENT': 'NECKLACE', 'LONG CHAIN PENDANT': 'NECKLACE', 'CHAIN PENDENT': 'NECKLACE', 'CHAIN PENDANT': 'NECKLACE', 'NECKLACE SET': 'NECKLACE' };

        function mtsSplitLine(line) {
            line = line.replace(/(\d) *, *(\d)/g, '$1,$2');
            let parts = line.split('\t'); let viaSpace = false;
            if (parts.length < 9) { parts = line.split(/\s{2,}/); viaSpace = true; }
            if (parts.length < 9) parts = line.split(/\s+/);
            parts = parts.map(p => p.trim());
            if (viaSpace) parts = mtsJoinProductParts(parts);
            return parts.length < 9 ? null : parts;
        }

        function mtsRenameProduct(prod) {
            const key = (prod || '').toString().toUpperCase().replace(/[,]+/g, ' ').replace(/\s+/g, ' ').trim();
            return MTS_PRODUCT_RENAME[key] || prod;
        }

        /* Detailed Dynamic Island list: every change on its own line, shown for 10 seconds (screen only - nothing here touches printing). */
        const MTS_NOTE_MS = 5000;
        function mtsNotifyLines(title, rows, type, foot) {
            const shown = foot ? rows.concat([foot]) : rows;
            if (typeof window.islandToast === 'function') window.islandToast(title, type, { lines: shown, ms: MTS_NOTE_MS });
            else toast(title, type);
            mtsPageNote(title, rows, type, foot);
        }

        /* Same notification, kept on the page in the island's look (screen only - printing untouched) */
        window.mtsPageNotes = {};
        function mtsPageNote(title, rows, type, foot) {
            const key = /^S\.No/.test(title) ? 'sno' : 'series';
            window.mtsPageNotes[key] = { title, rows, foot, type };
            mtsRenderPageNote();
        }
        function mtsClearPageNote() { window.mtsPageNotes = {}; mtsRenderPageNote(); }
        function mtsRenderPageNote() {
            const box = document.getElementById('mtsPageNote'), body = document.getElementById('mtsPageNoteBody');
            if (!box || !body) return;
            body.textContent = '';
            const keys = ['series', 'sno'].filter(k => window.mtsPageNotes[k]);
            box.style.display = keys.length ? 'block' : 'none';
            const span = (cls, txt) => { const e = document.createElement('span'); e.className = cls; e.textContent = txt; return e; };
            const pair = (row, k, from, to) => { if (k) row.appendChild(span('itl-k', k)); row.appendChild(span('itl-from', from)); row.appendChild(span('itl-arrow', '\u2192')); row.appendChild(span('itl-to', to)); };
            keys.forEach(k => {
                const n = window.mtsPageNotes[k];
                const sec = document.createElement('div'); sec.className = 'mts-page-note-sec';
                const msg = document.createElement('div'); msg.className = 'island-toast-msg multi';
                const t = document.createElement('div'); t.className = 'itl-title'; t.textContent = n.title; msg.appendChild(t);
                const list = document.createElement('div'); list.className = 'itl-list'; msg.appendChild(list);
                n.rows.forEach((ln, i) => {
                    const row = document.createElement('div'); row.className = 'itl-row'; row.style.setProperty('--i', Math.min(i, 6));
                    if (ln.tag) row.appendChild(span('itl-to', ln.tag + '  '));
                    if (ln.parts) ln.parts.forEach((pt, j) => { if (j) row.appendChild(span('itl-sep', '\u00b7')); pair(row, pt.k, pt.from, pt.to); });
                    else { pair(row, ln.label, ln.from, ln.to); if (ln.note) row.appendChild(span('itl-n', ln.note)); }
                    list.appendChild(row);
                });
                if (n.foot && typeof n.foot === 'string') { const f = document.createElement('div'); f.className = 'itl-row itl-foot'; f.textContent = n.foot; msg.appendChild(f); }
                sec.appendChild(msg); body.appendChild(sec);
            });
        }
        window.mtsClearPageNote = mtsClearPageNote;

        /* Boxed island card for one row: all 9 columns, changed ones show old -> new (screen only; Gwt & Lwt are shown but never altered). */
        const MTS_BOX_LABELS = ['S.No', 'Order No', 'GC', 'Design', 'Product', 'Code', 'SoRb', 'Gwt', 'Lwt'];
        function mtsBuildCard(parts, fromMap) {
            /* only the product name + the boxes that actually changed */
            return { sno: parts[0], name: parts[4], changed: false,
                fields: MTS_BOX_LABELS.map((k, i) => (fromMap[i] != null ? { k, v: parts[i], from: fromMap[i] } : null)).filter(Boolean) };
        }
        function mtsNotifyCards(title, cards, type, foot) {
            const MAX = 4, more = cards.length - MAX;   /* short & simple: first 4 changed rows, 5 seconds */
            if (more > 0) { cards = cards.slice(0, MAX); foot = '+' + more + ' more' + (foot ? ' \u00b7 ' + foot : ''); }
            if (typeof window.islandToast === 'function') window.islandToast(title, type, { cards, foot, ms: 5000 });
            else toast(title, type);
        }

        function mtsChangeProductSeries() {
            const ta = document.getElementById('mtsManualRaw');
            const lines = ta.value.split(/\r?\n/);
            if (!lines.some(l => l.trim())) { toast('Paste data first.', 'error'); return; }
            const counters = {}; let codeChanged = 0, nameChanged = 0;
            const rowsLog = [];   // one entry per line that changed
            const cardsLog = [];  // every row, shown as boxed cards in the island
            const out = lines.map(line => {
                if (!line.trim()) return line;
                const parts = mtsSplitLine(line.trim());
                if (!parts) return line;
                const changes = []; const fromMap = {};
                // Product name (col 5)
                const newProd = mtsRenameProduct(parts[4]);
                if (newProd !== parts[4]) { changes.push({ k: 'Product', from: parts[4], to: newProd }); fromMap[4] = parts[4]; parts[4] = newProd; nameChanged++; }
                // Code series (col 6)
                const m = parts[5].toUpperCase().match(/^([A-Z]+)(\d+)$/);
                if (m && MTS_SERIES_MAP[m[1]]) {
                    const tp = MTS_SERIES_MAP[m[1]];
                    counters[tp] = (counters[tp] || 0) + 1;
                    const newCode = tp + String(counters[tp]).padStart(3, '0');
                    if (newCode !== parts[5]) { codeChanged++; changes.push({ k: 'Code', from: parts[5], to: newCode }); fromMap[5] = parts[5]; }
                    parts[5] = newCode;
                }
                if (changes.length) rowsLog.push({ tag: '#' + parts[0] + ' ' + parts[4], parts: changes });
                if (changes.length) cardsLog.push(mtsBuildCard(parts, fromMap));
                return parts.join('\t');
            });
            ta.value = out.join('\n');
            window.mtsSeriesApplied = true;
            document.getElementById('mtsParseBtn').disabled = false;
            document.getElementById('mtsParseBtn').title = '';
            if (!rowsLog.length) { toast('Product names and codes are already in series. Parse Data is now enabled.', 'info'); return; }
            mtsNotifyLines('Series changed \u00b7 ' + rowsLog.length + ' rows \u00b7 ' + nameChanged + ' names \u00b7 ' + codeChanged + ' codes', rowsLog, 'success', 'Parse Data is now enabled');
        }

        function mtsChangeSno() {
            const ta = document.getElementById('mtsManualRaw');
            const lines = ta.value.split(/\r?\n/);
            if (!lines.some(l => l.trim())) { toast('Paste data first.', 'error'); return; }
            let n = 0; const rowsLog = []; const cardsLog = [];
            const out = lines.map(line => {
                if (!line.trim()) return line;
                const parts = mtsSplitLine(line.trim());
                if (!parts) return line;
                n++;
                const oldS = parts[0], newS = String(n);
                if (oldS !== newS) rowsLog.push({ label: 'S.No', from: oldS, to: newS, note: parts[4] });
                parts[0] = newS;
                if (oldS !== newS) cardsLog.push(mtsBuildCard(parts, { 0: oldS }));
                return parts.join('\t');
            });
            ta.value = out.join('\n');
            if (!rowsLog.length) { toast('S.No already runs 1 to ' + n + ' - no change needed.', 'info'); return; }
            mtsNotifyLines('S.No renumbered \u00b7 ' + rowsLog.length + ' of ' + n + ' rows changed', rowsLog, 'success');
        }

        function mtsLockParseBtn() {
            const b = document.getElementById('mtsParseBtn');
            if (b) { b.disabled = false; b.title = 'Parse the pasted rows'; }
            window.mtsSeriesApplied = false;
        }

        window.mtsLeftRows = []; window.mtsMixRows = [];

        function mtsMixToggle(on) {
            const c = document.getElementById('mtsMixCard'); if (c) c.style.display = on ? 'block' : 'none';
            const t = document.getElementById('mtsMixRaw');
            if (!on) { mtsMixClear(); }
            else if (t) setTimeout(function () { t.focus(); }, 50);
        }
        window.mtsMixToggle = mtsMixToggle;

        function mtsCountMixLines(text) {
            let n = 0;
            (text || '').split(/\r?\n/).forEach(function (ln) {
                if (!ln.trim()) return;
                const p = mtsSplitLine(ln.trim());
                if (p && /MIX/i.test(p[4] || '')) n++;
            });
            return n;
        }

        /* both sides feed ONE common Tag ID / Generate / Records process, each side parses on its own */
        function mtsApplyCombinedRows() {
            const rows = (window.mtsLeftRows || []).concat(window.mtsMixRows || []);
            window.mtsRawRows = rows;
            document.getElementById('mtsManualOutputSection').style.display = 'none';
            if (!rows.length) { document.getElementById('mtsManualTagIdSection').style.display = 'none'; document.getElementById('mtsManualTagIdBoxes').innerHTML = ''; mtsSetTagsConfirmed(false); return rows; }
            mtsRenderTagIdBoxes();
            document.getElementById('mtsManualTagIdSection').style.display = 'block';
            /* Tag ID Excel already uploaded -> boxes fill again by themselves, nothing to touch */
            if (window.mtsTagBlocks && window.mtsTagBlocks.length) { try { mtsTagFillBoxes(); } catch (e) {} }
            setTimeout(function () { const el = document.getElementById('mtsManualTagIdSection'); if (el && el.scrollIntoView) el.scrollIntoView({ behavior: 'smooth', block: 'start' }); }, 80);
            return rows;
        }

        function mtsMixClear() {
            const t = document.getElementById('mtsMixRaw'); if (t) t.value = '';
            const had = (window.mtsMixRows || []).length > 0;
            window.mtsMixRows = [];
            if (had) mtsApplyCombinedRows();
        }
        window.mtsMixClear = mtsMixClear;

        function mtsManualParse(side) {
            side = (side === 'mix') ? 'mix' : 'left';
            const leftText = document.getElementById('mtsManualRaw').value;
            if (side === 'left') {
                /* LEFT side: MIX ORNAMENTS is not allowed - paste it on the right side */
                if (mtsCountMixLines(leftText) > 0) {
                    toast('Mix Ornaments not allowed here. Tick "Enable Mix Ornaments" and paste those rows on the right side.', 'error');
                    const cb = document.getElementById('mtsMixEnable'); if (cb && !cb.checked) { cb.checked = true; mtsMixToggle(true); }
                    return;
                }
                const rows = mtsParseRaw(leftText);
                if (!rows.length) { toast('No valid rows found on the left side.', 'error'); return; }
                window.mtsLeftRows = rows;
                mtsApplyCombinedRows();
                toast('Left side: parsed ' + rows.length + ' rows' + ((window.mtsMixRows || []).length ? ' (+ ' + window.mtsMixRows.length + ' Mix Ornaments already parsed)' : '') + '. Now upload the Tag ID Excel.', 'success');
                return;
            }
            /* RIGHT side: only MIX ORNAMENTS rows, 1 to 10 */
            const mixText = (document.getElementById('mtsMixRaw') || { value: '' }).value;
            if (!mixText.trim()) { toast('Paste Mix Ornaments rows on the right side first.', 'error'); return; }
            let total = 0; mixText.split(/\r?\n/).forEach(function (ln) { if (ln.trim() && mtsSplitLine(ln.trim())) total++; });
            const mixQty = mtsCountMixLines(mixText);
            if (!total) { toast('No valid rows found on the right side (need 9 columns).', 'error'); return; }
            if (total !== mixQty) { toast('Only MIX ORNAMENTS rows are allowed on the right side.', 'error'); return; }
            if (mixQty > 10) { toast('Mix Ornaments Qty Should Only From 1 TO 10', 'error'); return; }
            const mixRows = mtsParseRaw(mixText);
            window.mtsMixRows = mixRows;
            mtsApplyCombinedRows();
            toast('Mix Ornaments: parsed ' + mixRows.length + ' rows' + ((window.mtsLeftRows || []).length ? ' (+ ' + window.mtsLeftRows.length + ' left side rows already parsed)' : '') + '. Now upload the Tag ID Excel.', 'success');
        }

        function mtsManualReset() { mtsClearPageNote(); mtsLockParseBtn(); window.mtsRawRows = []; window.mtsFinalRecords = []; document.getElementById('mtsManualRaw').value = ''; (function(){ var m = document.getElementById('mtsMixRaw'); if (m) m.value = ''; window.mtsLeftRows = []; window.mtsMixRows = []; })(); document.getElementById('mtsManualTagIdSection').style.display = 'none'; document.getElementById('mtsManualOutputSection').style.display = 'none'; document.getElementById('mtsManualTagIdBoxes').innerHTML = ''; mtsSetTagsConfirmed(false); }

        function mtsRenderTagIdBoxes() {
            const order = []; const counts = {};
            window.mtsRawRows.forEach(r => { const g = mtsGroupKey(r.product); if (!(g in counts)) { counts[g] = 0; order.push(g); } counts[g]++; });
            window.mtsGroupsOrder = order;
            let html = '';
            order.forEach((g, idx) => {
                const pieces = counts[g]; const isStud = (g === 'STUD');
                const needed = isStud ? Math.ceil(pieces / 2) : pieces;
                const helpText = isStud ? `${pieces} pcs → <b>${needed}</b> Tag IDs (one per pair)` : `${pieces} pcs (one Tag ID per line)`;
                const pal = ['#c2266e', '#1e88e5', '#00a65a', '#f39c12', '#8e44ad', '#00acc1', '#e53935', '#6d4c41', '#3949ab', '#7cb342'];
                const pc = pal[idx % pal.length];
                html += `<div class="mts-pcard mts-tagid-wrap" data-idx="${idx}" data-state="empty" style="--pc:${pc};--pc-soft:${pc}1a;">
                    <div class="mts-pcard-head"><div class="mts-pcard-name">${idx + 1}. ${g}</div><div class="mts-pcard-sub">${helpText}</div></div>
                    <div class="mts-pcard-range">First / Last Tag ID: —</div>
                    <div class="mts-pcard-list"><div class="mts-pcard-empty">Waiting for Tag ID Excel…</div></div>
                    <textarea class="mts-tagid-box" data-group="${g}" data-count="${needed}" rows="2" style="display:none;" readonly></textarea>
                    <div class="mts-tagid-status">0 / ${needed} tag IDs filled</div>
                </div>`;
            });
            const holder = document.getElementById('mtsManualTagIdBoxes');
            holder.innerHTML = html;
            holder.style.cssText = 'display:flex;flex-wrap:nowrap;gap:12px;overflow-x:auto;padding:4px 2px 10px;align-items:flex-start;';
            mtsSetTagsConfirmed(false);
        }

        function mtsTagBoxLineCount(box) { return box.value.split(/\r?\n/).map(l => l.trim()).filter(l => l.length > 0).length; }

        function mtsTagBoxLiveCheck(box) {
            const needed = parseInt(box.dataset.count, 10); const got = mtsTagBoxLineCount(box);
            const wrap = box.closest('.mts-tagid-wrap');
            const statusEl = wrap ? wrap.querySelector('.mts-tagid-status') : null;
            const nextBtn = wrap ? wrap.querySelector('.mts-next-btn') : null;
            const matched = (got === needed && needed > 0);
            if (statusEl) { statusEl.textContent = got + ' / ' + needed + ' tag IDs filled'; statusEl.style.color = matched ? '#00a65a' : (got > needed ? '#dd4b39' : '#777'); }
            box.style.borderColor = matched ? '#00a65a' : (got > 0 ? '#dd4b39' : '#ddd');
            if (nextBtn) nextBtn.disabled = !matched;
            if (wrap) {
                wrap.dataset.state = matched ? 'ok' : (got > 0 ? 'bad' : 'empty');
                const lines = box.value.split(/\r?\n/).map(l => l.trim()).filter(Boolean);
                const e = t => String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;');
                const list = wrap.querySelector('.mts-pcard-list');
                if (list) list.innerHTML = lines.length ? lines.map((t, i) => '<div class="mts-pcard-row"><span>' + (i + 1) + '</span><b>' + e(t) + '</b></div>').join('') : '<div class="mts-pcard-empty">Waiting for Tag ID Excel…</div>';
                const rg = wrap.querySelector('.mts-pcard-range');
                if (rg) rg.innerHTML = lines.length ? ('First: <b>' + e(lines[0]) + '</b>' + (lines.length > 1 ? ' &nbsp;&rarr;&nbsp; Last: <b>' + e(lines[lines.length - 1]) + '</b>' : '')) : 'First / Last Tag ID: —';
            }
            return matched;
        }

        function mtsTagBoxPasted(box) { const needed = parseInt(box.dataset.count, 10); const got = mtsTagBoxLineCount(box); const matched = mtsTagBoxLiveCheck(box); if (matched) toast(got + ' tag IDs filled.', 'success'); else toast('Please match the tagids (' + got + '/' + needed + ').', 'error'); }

        function mtsGoToProduct(newIdx) {
            const wraps = document.querySelectorAll('.mts-tagid-wrap'); if (!wraps.length) return;
            const currentIdx = Array.from(wraps).findIndex(w => w.style.display !== 'none');
            if (newIdx > currentIdx && currentIdx >= 0) { const cb = wraps[currentIdx].querySelector('.mts-tagid-box'); if (cb && !mtsTagBoxLiveCheck(cb)) { toast('Please match tagids first.', 'error'); return; } }
            if (newIdx < 0 || newIdx >= wraps.length) return;
            wraps.forEach(w => w.style.display = 'none'); wraps[newIdx].style.display = '';
            const ng = wraps[newIdx].querySelector('.mts-tagid-box').dataset.group; toast('Now check Tag IDs for ' + ng + '.', '');
        }

        function mtsManualBuildOutput() {
            const boxes = document.querySelectorAll('.mts-tagid-box'); const tagMap = {}; let ok = true;
            boxes.forEach(box => { const g = box.dataset.group; const expected = parseInt(box.dataset.count, 10); const lines = box.value.split(/\r?\n/).map(l => l.trim()).filter(l => l.length > 0); if (lines.length !== expected) { ok = false; box.style.borderColor = '#dd4b39'; } else box.style.borderColor = '#ddd'; tagMap[g] = lines; });
            if (!ok) { toast('Tag ID count mismatch. Check red boxes.', 'error'); return; }
            const groupRows = {};
            window.mtsRawRows.forEach(r => { const g = mtsGroupKey(r.product); if (!(g in groupRows)) groupRows[g] = []; groupRows[g].push(r); });
            Object.keys(groupRows).forEach(g => { const rows = groupRows[g]; const tags = tagMap[g] || []; if (g === 'STUD') { rows.sort((a, b) => mtsCodeNum(a.code) - mtsCodeNum(b.code)); let tIdx = 0; for (let i = 0; i < rows.length; i += 2) { const tag = tags[tIdx] || ''; rows[i].tagid = tag; if (rows[i + 1]) rows[i + 1].tagid = tag; tIdx++; } } else rows.forEach((r, i) => r.tagid = tags[i] || ''); });
            window.mtsFinalRecords = window.mtsRawRows.slice();

            const seenProducts = []; const byProduct = {};
            window.mtsFinalRecords.forEach(r => { const p = r.product; if (!(p in byProduct)) { byProduct[p] = []; seenProducts.push(p); } byProduct[p].push(r); });
            const outRows = []; let pieceCount = 0, recordCount = 0;
            seenProducts.forEach((p, idx) => {
                let recs = byProduct[p].slice(); pieceCount += recs.length;
                if (mtsGroupKey(p) === 'STUD') {
                    recs.sort((a, b) => mtsCodeNum(a.code) - mtsCodeNum(b.code));
                    for (let i = 0; i < recs.length; i += 2) { const a = recs[i], b = recs[i + 1]; outRows.push({ GC: a.gc, PRODUCT: a.product, CODE: a.code, DESIGN: a.design, SoRb: a.sorb, TagId: a.tagid, Gwt: mtsShow(mtsNum(a.gwt) + (b ? mtsNum(b.gwt) : 0)), Lwt: mtsNum(a.lwt).toFixed(3) }); recordCount++; }
                } else { recs.forEach(r => { outRows.push({ GC: r.gc, PRODUCT: r.product, CODE: r.code, DESIGN: r.design, SoRb: r.sorb, TagId: r.tagid, Gwt: mtsShow(r.gwt), Lwt: mtsNum(r.lwt).toFixed(3) }); recordCount++; }); }
                if (idx < seenProducts.length - 1) outRows.push({ GC: '', PRODUCT: '', CODE: '', DESIGN: '', SoRb: '', TagId: '', Gwt: '', Lwt: '' });
            });
            window.mtsManualOutputRows = outRows;

            let bodyHtml = '';
            outRows.forEach(r => { if (r.PRODUCT === '' && r.CODE === '') bodyHtml += `<tr><td colspan="8" style="height:8px;background:#f5f5f5;border:none;"></td></tr>`; else bodyHtml += `<tr><td>${r.GC}</td><td>${r.PRODUCT}</td><td>${r.CODE}</td><td>${r.DESIGN}</td><td>${r.SoRb}</td><td>${r.TagId}</td><td>${r.Gwt}</td><td>${r.Lwt}</td></tr>`; });
            document.getElementById('mtsManualOutputBody').innerHTML = bodyHtml;

            mtsManualRenderSummary();
            document.getElementById('mtsManualOutputSection').style.display = 'block';
            toast(pieceCount + ' pieces → ' + recordCount + ' record(s).', 'success');
        }

        function mtsManualRenderSummary() {
            if (!window.mtsFinalRecords || !window.mtsFinalRecords.length) return;
            const order = []; const groups = {};
            window.mtsFinalRecords.forEach(r => { const g = mtsGroupKey(r.product); if (!(g in groups)) { groups[g] = []; order.push(g); } groups[g].push(r); });
            const rows = []; let totalQty = 0, totalWt = 0;
            order.forEach((g, i) => { const recs = groups[g]; const qty = recs.reduce((s, r) => s + (r.pair ? 2 : 1), 0); const wt = recs.reduce((s, r) => s + mtsNum(r.gwt), 0); totalQty += qty; totalWt += wt; rows.push({ 'S.NO': i + 1, Product: g, Code: recs[0].code, Qty: qty, Weight: wt.toFixed(3) }); });
            rows.push({ 'S.NO': '', Product: 'TOTAL', Code: '', Qty: totalQty, Weight: totalWt.toFixed(3) });
            window.mtsSummaryRows = rows;
            const reqNo = document.getElementById('mtsReqNo').value || '';
            document.getElementById('mtsSummaryCaption').innerHTML = `REQ NO - ${reqNo}<br/>SURABI-QUALITY HALLMARKING-MALABAR(OMS)-22KT`;
            let html = '';
            rows.forEach(r => { const isTotal = r.Product === 'TOTAL'; html += `<tr${isTotal ? ' style="font-weight:700;background:#f5f5f5;"' : ''}><td style="border:1px solid #333;">${r['S.NO']}</td><td style="border:1px solid #333;">${r.Product}</td><td style="border:1px solid #333;">${r.Code}</td><td style="border:1px solid #333;">${r.Qty}</td><td style="border:1px solid #333;">${r.Weight}</td></tr>`; });
            document.getElementById('mtsSummaryBody').innerHTML = html;
        }

        function mtsRenderBarcodePanel() {
            if (!window.mtsFinalRecords || !window.mtsFinalRecords.length) { document.getElementById('mtsBarcodeEmpty').style.display = 'block'; document.getElementById('mtsBarcodeContent').style.display = 'none'; return; }
            document.getElementById('mtsBarcodeEmpty').style.display = 'none'; document.getElementById('mtsBarcodeContent').style.display = 'block';
            const order = []; const groups = {};
            window.mtsFinalRecords.forEach(r => { const g = mtsGroupKey(r.product); if (!(g in groups)) { groups[g] = []; order.push(g); } groups[g].push(r); });
            const out = [];
            order.forEach(g => {
                let recs = groups[g].slice();
                if (g === 'STUD') {
                    recs.sort((a, b) => mtsCodeNum(a.code) - mtsCodeNum(b.code));
                    for (let i = 0; i < recs.length; i += 2) { const a = recs[i], b = recs[i + 1]; if (b) out.push({ Code: a.code, DNo: a.design, SoRb: a.sorb, TagId: a.tagid, Gwt: (mtsNum(a.gwt) + mtsNum(b.gwt)).toFixed(3), Lwt: mtsNum(a.lwt).toFixed(3) }); else out.push({ Code: a.code, DNo: a.design, SoRb: a.sorb, TagId: a.tagid, Gwt: mtsNum(a.gwt).toFixed(3), Lwt: mtsNum(a.lwt).toFixed(3) }); }
                } else { recs.forEach(r => out.push({ Code: r.code, DNo: r.design, SoRb: r.sorb, TagId: r.tagid, Gwt: mtsNum(r.gwt).toFixed(3), Lwt: mtsNum(r.lwt).toFixed(3) })); }
            });
            window.mtsBarcodeRows = out;
            let html = '';
            out.forEach(r => { html += `<tr><td>${r.Code}</td><td>${r.DNo}</td><td>${r.SoRb}</td><td>${r.TagId}</td><td>${r.Gwt}</td><td>${r.Lwt}</td></tr>`; });
            document.getElementById('mtsBarcodeBody').innerHTML = html;
        }

        function mtsGenerateBarcodeLabels() {
            if (!window.mtsBarcodeRows || !window.mtsBarcodeRows.length) { toast('No barcode rows to print yet.', 'error'); return; }
            const records = window.mtsBarcodeRows.map(r => ({ code: r.Code, dno: r.DNo, sorb: r.SoRb, tagid: r.TagId, gwt: r.Gwt, lwt: r.Lwt }));
            if (typeof generateLabels === 'function') { switchTab('labels'); generateLabels(records, true); updateLabelTypeStats(records); toast('Labels generated from Barcode Printing data.', 'success'); }
        }

        function mtsRenderUploadPanel() {
            if (!window.mtsFinalRecords || !window.mtsFinalRecords.length) { document.getElementById('mtsUploadEmpty').style.display = 'block'; document.getElementById('mtsUploadContent').style.display = 'none'; return; }
            document.getElementById('mtsUploadEmpty').style.display = 'none'; document.getElementById('mtsUploadContent').style.display = 'block';
            const seenProducts = []; const byProduct = {};
            window.mtsFinalRecords.forEach(r => { if (!(r.product in byProduct)) { byProduct[r.product] = []; seenProducts.push(r.product); } byProduct[r.product].push(r); });
            const out = [];
            seenProducts.forEach(p => {
                let recs = byProduct[p].slice(); const category = mtsCategoryLabel(p);
                if (mtsGroupKey(p) === 'STUD') {
                    recs.sort((a, b) => mtsCodeNum(a.code) - mtsCodeNum(b.code));
                    const odd = recs.filter(r => mtsCodeNum(r.code) % 2 === 1);
                    const even = recs.filter(r => mtsCodeNum(r.code) % 2 === 0);
                    odd.forEach(r => out.push({ 'Item Category': category, Quantity: 1, 'Item Category Weight (Gms)': mtsShow(r.gwt), 'Declared Purity': '22K916', 'Tag Id': r.tagid }));
                    even.forEach(r => out.push({ 'Item Category': category, Quantity: 1, 'Item Category Weight (Gms)': mtsShow(r.gwt), 'Declared Purity': '22K916', 'Tag Id': 'A' + r.tagid }));
                } else { recs.forEach(r => {
                    if (r.pair) { out.push({ 'Item Category': category, Quantity: 1, 'Item Category Weight (Gms)': mtsShow(r.pair[0]), 'Declared Purity': '22K916', 'Tag Id': r.tagid }); out.push({ 'Item Category': category, Quantity: 1, 'Item Category Weight (Gms)': mtsShow(r.pair[1]), 'Declared Purity': '22K916', 'Tag Id': 'A' + r.tagid }); }
                    else out.push({ 'Item Category': category, Quantity: 1, 'Item Category Weight (Gms)': mtsShow(r.gwt), 'Declared Purity': '22K916', 'Tag Id': r.tagid });
                }); }
            });
            window.mtsUploadRows = out;
            let html = '';
            out.forEach(r => { html += `<tr><td>${r['Item Category']}</td><td>${r.Quantity}</td><td>${r['Item Category Weight (Gms)']}</td><td>${r['Declared Purity']}</td><td>${r['Tag Id']}</td></tr>`; });
            document.getElementById('mtsUploadBody').innerHTML = html;
        }

        function mtsCopyTable(varName) { const data = window[varName]; if (!data || !data.length) { toast('Nothing to copy yet.', 'error'); return; } copyTableToClipboard(data); }

        function mtsDownloadCsv(varName, filename) {
            const data = window[varName]; if (!data || !data.length) { toast('Nothing to export yet.', 'error'); return; }
            try {
                const csvEscape = v => { let s = (v === undefined || v === null) ? '' : String(v); if (s.includes(',') || s.includes('"') || s.includes('\n')) s = '"' + s.replace(/"/g, '""') + '"'; return s; };
                const headers = Object.keys(data[0]); const lines = [headers.map(csvEscape).join(',')];
                data.forEach(row => { lines.push(headers.map(h => csvEscape(row[h])).join(',')); });
                const csv = '\uFEFF' + lines.join('\n');
                const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
                const link = document.createElement('a'); link.href = URL.createObjectURL(blob); link.download = filename + '.csv';
                document.body.appendChild(link); link.click(); document.body.removeChild(link); URL.revokeObjectURL(link.href);
                toast('✅ CSV downloaded (Calibri-ready).', 'success');
            } catch (e) { toast('Export failed: ' + e.message, 'error'); }
        }

        function mtsDownloadXls(varName, filename) {
            const data = window[varName]; if (!data || !data.length) { toast('Nothing to export yet.', 'error'); return; }
            try {
                const ws = XLSX.utils.json_to_sheet(data);
                const range = XLSX.utils.decode_range(ws['!ref'] || 'A1');
                for (let R = range.s.r; R <= range.e.r; R++) {
                    for (let C = range.s.c; C <= range.e.c; C++) {
                        const addr = XLSX.utils.encode_cell({ r: R, c: C });
                        if (ws[addr]) {
                            if (!ws[addr].s) ws[addr].s = {};
                            ws[addr].s.font = { name: 'Calibri', sz: 11 };
                        }
                    }
                }
                const wb = XLSX.utils.book_new();
                XLSX.utils.book_append_sheet(wb, ws, 'Sheet1');
                XLSX.writeFile(wb, filename + '.xls', { bookType: 'biff8' });
                toast('Excel (Calibri font) downloaded.', 'success');
            } catch (e) { toast('Export failed: ' + e.message, 'error'); }
        }

        function mtsDownloadTsv(varName, filename) {
            const data = window[varName]; if (!data || !data.length) { toast('Nothing to export yet.', 'error'); return; }
            try {
                const headers = Object.keys(data[0]); const lines = [headers.join('\t')];
                data.forEach(row => { const vals = headers.map(h => { let v = row[h] !== undefined && row[h] !== null ? row[h] : ''; if (typeof v === 'string' && (v.includes('\t') || v.includes('\n') || v.includes('"'))) v = '"' + v.replace(/"/g, '""') + '"'; return String(v); }); lines.push(vals.join('\t')); });
                const tsv = lines.join('\n');
                const blob = new Blob([tsv], { type: 'text/tab-separated-values;charset=utf-8' });
                const link = document.createElement('a'); link.href = URL.createObjectURL(blob); link.download = filename + '.tsv';
                document.body.appendChild(link); link.click(); document.body.removeChild(link); URL.revokeObjectURL(link.href);
                toast('✅ TSV downloaded (Calibri-ready).', 'success');
            } catch (e) { toast('Export failed: ' + e.message, 'error'); }
        }

        // ==============================
        //  GLOBAL EXPORTS
        // ==============================
        window.switchTab = switchTab;
        window.showDetail = showDetail;
        window.clearManualForm = clearManualForm;
        window.selectAllManual = selectAllManual;
        window.deleteSelectedManual = deleteSelectedManual;
        window.clearAllManual = clearAllManual;
        window.toggleAllManual = toggleAllManual;
        window.handleExcel = handleExcel;
        window.dragOver = dragOver; window.dragLeave = dragLeave; window.dropFile = dropFile;
        window.downloadTemplate = downloadTemplate; window.cancelImport = cancelImport;
        window.toggleAllLabels = toggleAllLabels; window.applyFontChange = applyFontChange;
        window.filterLabels = filterLabels;
        window.parsePasteData = parsePasteData; window.clearPasteData = clearPasteData;
        window.confirmPasteImport = confirmPasteImport; window.parsePasteDataAndPrintAll = parsePasteDataAndPrintAll;
        window.updateLabelTypeStats = updateLabelTypeStats; window.filterLabelsByType = filterLabelsByType;
        window.printByType = printByType;
        window.applyFormatSettings = applyFormatSettings; window.resetFormatSettings = resetFormatSettings;
        window.applyQrAlignment = applyQrAlignment; window.applyLayoutSettings = applyLayoutSettings;
        window.applyColorSettings = applyColorSettings; window.resetColorSettings = resetColorSettings;
        window.saveCustomPreset = saveCustomPreset; window.loadCustomPreset = loadCustomPreset;
        window.applyAllCustomSettings = applyAllCustomSettings;
        window.renderFieldList = renderFieldList; window.toggleField = toggleField;
        window.addCustomField = addCustomField; window.removeCustomField = removeCustomField;
        window.removeAllCustomFields = removeAllCustomFields; window.applyFieldChanges = applyFieldChanges;
        window.resetFieldsToDefault = resetFieldsToDefault;
        window.previewQrEdits = previewQrEdits; window.applyQrEdits = applyQrEdits;
        window.applyQrEditsAndRegenerate = applyQrEditsAndRegenerate; window.resetQrEdits = resetQrEdits;
        window.selectBarcodeType = selectBarcodeType; window.applyBarcodeType = applyBarcodeType;
        window.applyBarcodeTypeAndRegenerate = applyBarcodeTypeAndRegenerate;
        window.performSearchGenerate = performSearchGenerate; window.toggleAllSearch = toggleAllSearch;
        window.generateFromSearch = generateFromSearch; window.generateAllFromSearch = generateAllFromSearch;
        window.generateSingleFromSearch = generateSingleFromSearch; window.clearSearchGenerate = clearSearchGenerate;
        window.openBellModal = openBellModal; window.closeBellModal = closeBellModal;
        window.updateBellBadge = updateBellBadge; window.updateBellModalContent = updateBellModalContent;
        window.addManualRecord = addManualRecord; window.updateManualRecord = updateManualRecord;
        window.generateFromManual = generateFromManual;
        window.printAllLabels = printAllLabels; window.printSelectedLabels = printSelectedLabels;
        window.printSingleLabel = printSingleLabel;
        window.clearLabelsPreview = clearLabelsPreview;
        window.renderHistoryPanel = renderHistoryPanel; window.toggleAllHistory = toggleAllHistory;
        window.printHistorySingleRow = printHistorySingleRow;
        window.printHistorySelected = printHistorySelected;
        window.confirmHistoryEditPrint = confirmHistoryEditPrint;
        window.openHistoryEditBeforePrint = openHistoryEditBeforePrint;
        window.printHistoryAll = printHistoryAll;
        window.logPrintHistory = logPrintHistory;
        window.loadMtsManualSample = loadMtsManualSample;
        window.loadMtsManualSampleTags = loadMtsManualSampleTags; window.loadPasteSample = loadPasteSample;
        window.mtsManualParse = mtsManualParse; window.mtsManualReset = mtsManualReset;
        window.mtsChangeProductSeries = mtsChangeProductSeries; window.mtsChangeSno = mtsChangeSno;
        window.mtsManualBuildOutput = mtsManualBuildOutput; window.mtsManualRenderSummary = mtsManualRenderSummary;
        window.mtsRenderBarcodePanel = mtsRenderBarcodePanel; window.mtsRenderUploadPanel = mtsRenderUploadPanel;
        window.mtsGenerateBarcodeLabels = mtsGenerateBarcodeLabels;
        window.mtsCopyTable = mtsCopyTable; window.mtsDownloadXls = mtsDownloadXls; window.mtsDownloadTsv = mtsDownloadTsv;
        window.mtsDownloadCsv = mtsDownloadCsv;
        window.mtsTagBoxLiveCheck = mtsTagBoxLiveCheck; window.mtsTagBoxPasted = mtsTagBoxPasted;
        window.mtsGoToProduct = mtsGoToProduct;
        window.mtsDownloadTagTemplate = mtsDownloadTagTemplate; window.mtsApplyTagsGuard = mtsApplyTagsGuard; window.mtsGroupKey = mtsGroupKey; window.mtsTagExcelUpload = mtsTagExcelUpload; window.mtsDownloadBalanceTagId = mtsDownloadBalanceTagId;
        window.__resetDetailModalWidth = __resetDetailModalWidth;


        console.log('✅ QR fix applied — smooth re-sampling + print-size-aware scale.');
        console.log('✅ Login scene: pure green mountains, snow V-shape removed.');

        /* ═══ TWO MINIONS — one on the LEFT side and one on the RIGHT side of the dynamic island; pupils track the mouse ═══ */
        (function minionBuddy() {
            const isl = document.getElementById('dynIsland');
            const first = document.getElementById('dynMinion');
            const wrap = document.getElementById('appWrapper');
            if (!isl || !first) return;

            /* clone minion #1 -> minion #2 (ids made unique so gradients / clip-paths / pupils don't clash) */
            const second = first.cloneNode(true);
            second.id = 'dynMinion2';
            second.querySelectorAll('[id]').forEach(function (n) { n.id = n.id + '2'; });
            second.querySelectorAll('*').forEach(function (n) {
                ['fill', 'clip-path', 'stroke'].forEach(function (a) {
                    const v = n.getAttribute(a);
                    if (v && v.indexOf('url(#') === 0) n.setAttribute(a, v.replace(/url\(#([^)]+)\)/, 'url(#$12)'));
                });
            });
            first.parentNode.insertBefore(second, first.nextSibling);

            const MAX = 6.2;                 /* how far a pupil may travel inside the white (viewBox units) */
            const OVERLAP = 6;               /* px the minions tuck behind the top bar's bottom edge */
            const SIDE_GAP = 8;              /* px between island and each minion */
            const BUBBLE_ROOM = 46;          /* extra px on the right while the toast icon bubble is out */
            let mouse = { x: window.innerWidth / 2, y: window.innerHeight / 2 };

            function make(el, side) {
                const svg = el.querySelector('svg');
                const pl = el.querySelector('[id^="mnPupilL"]');
                const pr = el.querySelector('[id^="mnPupilR"]');
                return { el: el, svg: svg, side: side, lastKey: '',
                         eyes: [ { g: pl, cx: 42, cy: 46, x: 0, y: 0 }, { g: pr, cx: 78, cy: 46, x: 0, y: 0 } ] };
            }
            const minions = [ make(first, -1), make(second, 1) ].filter(function (m) { return m.svg && m.eyes[0].g && m.eyes[1].g; });
            if (!minions.length) return;

            function setMouse(x, y) { mouse.x = x; mouse.y = y; }
            window.addEventListener('mousemove', function (e) { setMouse(e.clientX, e.clientY); }, { passive: true });
            window.addEventListener('pointermove', function (e) { setMouse(e.clientX, e.clientY); }, { passive: true });
            window.addEventListener('touchmove', function (e) { if (e.touches[0]) setMouse(e.touches[0].clientX, e.touches[0].clientY); }, { passive: true });

            function frame() {
                requestAnimationFrame(frame);
                const hidden = !wrap || wrap.style.display === 'none';
                if (hidden) { minions.forEach(function (m) { m.el.style.visibility = 'hidden'; }); return; }

                const r = isl.getBoundingClientRect();
                const y = r.top - OVERLAP;                       /* hang from the top bar, level with the island */
                const toasting = isl.classList.contains('toasting');

                minions.forEach(function (m) {
                    /* 1) follow the island (it grows, shrinks, bumps and shows toasts) - one minion on each SIDE */
                    const w = m.el.offsetWidth;
                    let x;
                    if (m.side < 0) x = r.left - SIDE_GAP - w;                                   /* left of the island  */
                    else x = r.right + SIDE_GAP + (toasting ? BUBBLE_ROOM : 0);                 /* right of the island (clear of the toast icon bubble) */
                    const key = x.toFixed(1) + '|' + y.toFixed(1);
                    if (key !== m.lastKey) { m.el.style.transform = 'translate(' + x.toFixed(1) + 'px,' + y.toFixed(1) + 'px)'; m.lastKey = key; }
                    m.el.style.visibility = 'visible';

                    /* 2) eyes: mouse position -> SVG units, pupils glide toward it */
                    const ctm = m.svg.getScreenCTM();
                    if (!ctm) return;
                    const pt = m.svg.createSVGPoint();
                    pt.x = mouse.x; pt.y = mouse.y;
                    const p = pt.matrixTransform(ctm.inverse());
                    m.eyes.forEach(function (e) {
                        const dx = p.x - e.cx, dy = p.y - e.cy;
                        const d = Math.hypot(dx, dy) || 1;
                        const k = Math.min(1, d / 30);
                        const tx = dx / d * MAX * k, ty = dy / d * MAX * k;
                        e.x += (tx - e.x) * 0.3; e.y += (ty - e.y) * 0.3;
                        e.g.setAttribute('transform', 'translate(' + e.x.toFixed(2) + ' ' + e.y.toFixed(2) + ')');
                    });
                });
            }
            requestAnimationFrame(frame);

            /* ── CLICK either minion -> both dance for 3 seconds (with a happy face) ── */
            const DANCE_MS = 3000;
            let danceTimer = null, danceSmile = false;
            function stopDance() {
                clearTimeout(danceTimer); danceTimer = null;
                minions.forEach(function (m) { m.el.classList.remove('mn-dance'); });
                if (danceSmile) { danceSmile = false; if (!isl.classList.contains('toasting')) setMood('idle'); }
            }
            function startDance() {
                clearTimeout(danceTimer);
                minions.forEach(function (m) { m.el.classList.add('mn-dance'); });
                if (!danceSmile && minions[0].el.getAttribute('data-mood') === 'idle') { danceSmile = true; setMood('smile'); }
                danceTimer = setTimeout(stopDance, DANCE_MS);
            }
            minions.forEach(function (m) {
                m.el.addEventListener('click', function (e) { e.stopPropagation(); startDance(); });
            });

            /* ── MOODS driven by the island toast (both minions react together) ──
               error   : 2s laugh  -> 2s angry
               success : 2s smile  -> 2s thumbs-up
               (gold / info toasts leave the minions neutral) */
            let moodTimers = [];
            function stopMood() { moodTimers.forEach(clearTimeout); moodTimers = []; }
            function setMood(m) { minions.forEach(function (x) { x.el.setAttribute('data-mood', m); }); }
            function playMood(seq) {
                stopMood();
                let t = 0;
                seq.forEach(function (step, i) {
                    if (i === 0) setMood(step[0]); else moodTimers.push(setTimeout(setMood, t, step[0]));
                    t += step[1];
                });
                moodTimers.push(setTimeout(setMood, t, 'idle'));
            }
            const origToast = window.islandToast;
            if (typeof origToast === 'function') {
                window.islandToast = function (msg, type) {
                    const res = origToast.apply(this, arguments);
                    if (type === 'error') playMood([['laugh', 2000], ['angry', 2000]]);
                    else if (type === 'success') playMood([['smile', 2000], ['thumb', 2000]]);
                    else { stopMood(); setMood('idle'); }
                    return res;
                };
            }
            /* toast dismissed early (click) -> back to neutral straight away */
            new MutationObserver(function () {
                if (!isl.classList.contains('toasting')) { stopMood(); setMood('idle'); }
            }).observe(isl, { attributes: true, attributeFilter: ['class'] });
        })();

        /* ═══ LOGIN POP MESSAGE — drops from the top edge and stays 3 seconds (success / failure). The minions are no longer on the login page. ═══ */
        (function loginPop() {
            const pop = document.getElementById('loginPop');
            const popIco = document.getElementById('loginPopIcon'), popMsg = document.getElementById('loginPopMsg');
            if (!pop) return;
            let popTimer = null;
            window.loginMinionReact = function (type, msg) {      /* name kept: called from the login handler */
                const ok = type === 'success';
                clearTimeout(popTimer);
                popIco.className = 'fa ' + (ok ? 'fa-check-circle' : 'fa-times-circle');
                popMsg.textContent = msg;
                pop.classList.remove('show', 'ok', 'err');
                void pop.offsetWidth;                                   /* restart the 3 s progress bar */
                pop.classList.add(ok ? 'ok' : 'err', 'show');
                popTimer = setTimeout(function () { pop.classList.remove('show'); }, 3000);
            };
        })();


        /* ═══ LAMP LOGIN — drag (or tap / Enter on) the thread: the light opens around the login card ═══ */
        (function lampLogin() {
            const overlay = document.getElementById('loginOverlay'), th = document.getElementById('lampThread'), close = document.getElementById('lampClose');
            if (!overlay || !th) return;
            const BASE = 92, MAXPULL = 120, TRIGGER = 34;
            let drag = null, pulled = 0, moved = false;
            function setLen(extra) { th.style.height = (BASE + extra) + 'px'; }
            /* light colour: while the light is on, the hue steps every 0.5 s (every 2 s when the device asks for reduced motion) */
            const calmMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
            let colTimer = null, hueStep = 0;
            function stopColors() { if (colTimer) { clearInterval(colTimer); colTimer = null; } }
            function startColors() {
                stopColors();
                colTimer = setInterval(function () {
                    if (overlay.style.display === 'none') { stopColors(); return; }   /* login finished -> stop */
                    hueStep++;
                    overlay.style.setProperty('--lh', String(52 + hueStep * 47));      /* golden-angle-ish step = a clearly different colour each time */
                }, calmMotion ? 2000 : 500);
            }
            /* the whole lamp swings like a pendulum for a moment after the thread is pulled */
            const swing = document.getElementById('lampSwing');
            function kick() { if (!swing) return; swing.classList.remove('lamp-kick'); void swing.offsetWidth; swing.classList.add('lamp-kick'); }
            if (swing) swing.addEventListener('animationend', function (e) { if (e.target === swing && e.animationName === 'lampKick') swing.classList.remove('lamp-kick'); });
            /* dust motes */
            const dust = document.getElementById('lampDust');
            if (dust) {
                const frag = document.createDocumentFragment();
                for (let i = 0; i < 34; i++) {
                    const m = document.createElement('i'), sz = 1.4 + Math.random() * 2.4;
                    m.style.width = m.style.height = sz.toFixed(1) + 'px';
                    m.style.left = (8 + Math.random() * 84).toFixed(1) + '%';
                    m.style.top = (12 + Math.random() * 84).toFixed(1) + '%';
                    m.style.setProperty('--d', (8 + Math.random() * 9).toFixed(1) + 's');
                    m.style.setProperty('--dl', (-Math.random() * 14).toFixed(1) + 's');
                    m.style.setProperty('--dx', (Math.random() * 60 - 30).toFixed(0) + 'px');
                    m.style.setProperty('--o', (0.35 + Math.random() * 0.55).toFixed(2));
                    frag.appendChild(m);
                }
                dust.appendChild(frag);
            }

            function toggle(force) {
                const lit = typeof force === 'boolean' ? force : !overlay.classList.contains('lamp-on');
                overlay.classList.toggle('lamp-on', lit);
                kick();
                if (lit) startColors(); else stopColors();
                th.setAttribute('aria-pressed', lit ? 'true' : 'false');
                if (lit) setTimeout(function () { const u = document.getElementById('loginUserId'); if (u && overlay.style.display !== 'none') u.focus(); }, 800);
            }
            th.addEventListener('pointerdown', function (e) {
                drag = { y: e.clientY }; moved = false; pulled = 0;
                th.classList.add('pulling');
                try { th.setPointerCapture(e.pointerId); } catch (x) {}
                e.preventDefault();
            });
            th.addEventListener('pointermove', function (e) {
                if (!drag) return;
                pulled = Math.max(0, Math.min(MAXPULL, e.clientY - drag.y));
                if (pulled > 3) moved = true;
                setLen(pulled);
            });
            function release(cancel) {
                if (!drag) return;
                const fire = !cancel && (pulled >= TRIGGER || !moved);      /* pulled far enough, or a simple tap */
                drag = null; pulled = 0;
                th.classList.remove('pulling'); setLen(0);                    /* the thread springs back */
                if (fire) toggle();
            }
            th.addEventListener('pointerup', function () { release(false); });
            th.addEventListener('pointercancel', function () { release(true); });
            th.addEventListener('keydown', function (e) {
                if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); setLen(30); setTimeout(function () { setLen(0); }, 140); toggle(); }
            });
            if (close) close.addEventListener('click', function () { toggle(false); });
        })();

        /* ═══ HEART PARTICLES — hearts, sparkles and dots float up around the heart-shaped login ═══ */
        (function heartParticles() {
            const layer = document.getElementById('heartParticles'); if (!layer) return;
            const GLYPHS = ['\u2665', '\u2665', '\u2665', '\u2726', '\u2022'];
            const frag = document.createDocumentFragment();
            for (let i = 0; i < 52; i++) {
                const p = document.createElement('span');
                const dot = i % 5 === 4;
                p.className = 'hp' + (dot ? ' dot' : '');
                if (!dot) { p.textContent = GLYPHS[i % GLYPHS.length]; p.style.fontSize = (8 + Math.random() * 14).toFixed(1) + 'px'; }
                const dur = 6 + Math.random() * 6;
                p.style.left = (6 + Math.random() * 88).toFixed(1) + '%'; p.style.bottom = (Math.random() * 30).toFixed(1) + '%'; p.style.setProperty('--rise', (240 + Math.random() * 200).toFixed(0) + 'px');
                p.style.setProperty('--dx', (Math.random() * 50 - 25).toFixed(0) + 'px');
                p.style.setProperty('--rt', (Math.random() * 50 - 25).toFixed(0) + 'deg');
                p.style.animationDuration = dur.toFixed(2) + 's';
                p.style.animationDelay = (-Math.random() * dur).toFixed(2) + 's';
                frag.appendChild(p);
            }
            layer.appendChild(frag);
        })();

        /* ═══ HEART GLITTER — tiny stars twinkle all over the red heart ═══ */
        (function heartGlitter() {
            const g = document.getElementById('heartGlitter'); if (!g) return;
            const frag = document.createDocumentFragment();
            for (let i = 0; i < 90; i++) {
                const d = document.createElement('span');
                d.className = 'gl' + (i % 6 === 0 ? ' big' : '') + (i % 9 === 0 ? ' star' : '') + (i % 4 === 1 ? ' gold' : '');
                d.style.left = (Math.random() * 100).toFixed(1) + '%';
                d.style.top = (Math.random() * 100).toFixed(1) + '%';
                const dur = 1.2 + Math.random() * 2.2;
                d.style.animationDuration = dur.toFixed(2) + 's';
                d.style.animationDelay = (-Math.random() * dur).toFixed(2) + 's';
                frag.appendChild(d);
            }
            g.appendChild(frag);
        })();

        /* ═══ HEART PRO FX — 3D mouse tilt, moving gloss, typing + login bursts ═══ */
        (function heartPro() {
            const wrap = document.querySelector('.login-wrap'), card = document.getElementById('loginCard'), glit = document.getElementById('heartGlitter');
            const overlay = document.getElementById('loginOverlay');
            if (!wrap || !card || !overlay) return;
            const calm = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
            if (!calm) {
                overlay.addEventListener('mousemove', function (e) {
                    const r = card.getBoundingClientRect(); if (!r.width) return;
                    const nx = (e.clientX - (r.left + r.width / 2)) / (window.innerWidth / 2);
                    const ny = (e.clientY - (r.top + r.height / 2)) / (window.innerHeight / 2);
                    wrap.style.setProperty('--ty', (Math.max(-1, Math.min(1, nx)) * 9).toFixed(2) + 'deg');
                    wrap.style.setProperty('--tx', (Math.max(-1, Math.min(1, ny)) * -7).toFixed(2) + 'deg');
                    if (glit) {
                        glit.style.setProperty('--mx', Math.max(10, Math.min(90, (e.clientX - r.left) / r.width * 100)).toFixed(1) + '%');
                        glit.style.setProperty('--my', Math.max(8, Math.min(60, (e.clientY - r.top) / r.height * 100)).toFixed(1) + '%');
                    }
                }, { passive: true });
                overlay.addEventListener('mouseleave', function () { wrap.style.setProperty('--tx', '0deg'); wrap.style.setProperty('--ty', '0deg'); });
            }
            function burst(n, far) {
                if (calm) return;
                const frag = document.createDocumentFragment();
                for (let i = 0; i < n; i++) {
                    const b = document.createElement('span'); b.className = 'hb';
                    b.textContent = i % 3 === 0 ? '\u2726' : '\u2665';
                    b.style.fontSize = (8 + Math.random() * 14).toFixed(0) + 'px';
                    const a = Math.random() * Math.PI * 2, d = (far ? 150 : 70) + Math.random() * (far ? 170 : 90);
                    b.style.setProperty('--bx', (Math.cos(a) * d).toFixed(0) + 'px');
                    b.style.setProperty('--by', (Math.sin(a) * d * 0.85).toFixed(0) + 'px');
                    b.style.setProperty('--br', (Math.random() * 120 - 60).toFixed(0) + 'deg');
                    b.addEventListener('animationend', function () { b.remove(); });
                    frag.appendChild(b);
                }
                card.appendChild(frag);
            }
            let lastBurst = 0, typingTimer = null;
            card.addEventListener('input', function () {
                card.classList.add('typing'); clearTimeout(typingTimer); typingTimer = setTimeout(function () { card.classList.remove('typing'); }, 700);
                const now = Date.now(); if (now - lastBurst > 160) { lastBurst = now; burst(3, false); }
            });
            card.addEventListener('focusin', function () { burst(5, false); });
            const okHook = window.__ffOnLoginSuccess, failHook = window.__ffOnLoginFail;
            window.__ffOnLoginSuccess = function () { if (okHook) okHook.apply(this, arguments); burst(36, true); };
            window.__ffOnLoginFail = function () { if (failHook) failHook.apply(this, arguments); burst(6, false); };
        })();
