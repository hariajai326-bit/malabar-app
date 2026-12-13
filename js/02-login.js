        // User list and passwords are in the database (checked on the server). Names come back at login.

        function getUserInitials(name) { if (!name) return '?'; const parts = String(name).split(/[\s.]+/).filter(Boolean); if (parts.length >= 2) return (parts[0][0] + parts[1][0]).toUpperCase(); return (parts[0] || '?').substring(0, 2).toUpperCase(); }

        // ==============================
        //  LOGIN
        // ==============================
        function getTimeBasedGreeting(date = new Date()) {
            const hour = date.getHours();
            if (hour >= 5 && hour < 12) return 'Good Morning';
            if (hour >= 12 && hour < 17) return 'Good Afternoon';
            if (hour >= 17 && hour < 21) return 'Good Evening';
            return 'Good Night';
        }

        function showLoginWelcome(displayName) {
            const greeting = getTimeBasedGreeting();
            const name = String(displayName || 'User').trim() || 'User';
            const message = `Hey, Welcome ${name}! ${greeting}! What Can We Do Now?`;
            /* The existing Dynamic Island toast automatically sizes to this message and stays for 4 seconds. */
            if (typeof window.islandToast === 'function') window.islandToast(message, 'success');
            else toast(message, 'success');
        }

        let loginBusy = false;   /* true while the 3-second success reaction is playing */
        async function handleLogin() {
            if (loginBusy) return;
            const u = document.getElementById('loginUserId').value.trim();
            const p = document.getElementById('loginPassword').value.trim();
            /* password is checked on the server (Netlify Function); the browser never holds passwords */
            const serverOk = (u && p) ? await window.rkrLogin(u, p) : false;
            if (serverOk) {
                loginBusy = true;
                localStorage.setItem('rkr_auth', 'true'); localStorage.setItem('rkr_user', u);
                if (typeof window.__ffOnLoginSuccess === 'function') window.__ffOnLoginSuccess();
                const displayName = localStorage.getItem('rkr_name') || u;
                /* login page: pop message on top + both top minions thumbs-up for 3 seconds, then the app opens */
                const hasMinions = typeof window.loginMinionReact === 'function';
                if (hasMinions) window.loginMinionReact('success', '');
                setTimeout(() => {
                    document.getElementById('loginOverlay').style.display = 'none';
                    document.getElementById('appWrapper').style.display = 'block';
                }, hasMinions ? 3000 : 500);
                document.getElementById('topbarUserName').textContent = displayName;
                const _av = document.getElementById('topbarUserInitials'); if (_av) _av.textContent = getUserInitials(displayName);
                if (typeof switchTab === 'function') switchTab('manual');
            } else {
                const err = document.getElementById('loginErrorMsg');
                err.style.display = 'block';
                setTimeout(() => err.style.display = 'none', 4000);
                if (typeof window.__ffOnLoginFail === 'function') window.__ffOnLoginFail();
                /* login page: pop message on top + both top minions angry for 3 seconds */
                if (typeof window.loginMinionReact === 'function') window.loginMinionReact('error', 'Login failed! Invalid credentials');
            }
        }

        document.getElementById('loginBtn').addEventListener('click', handleLogin);
        document.getElementById('loginUserId').addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); document.getElementById('loginPassword').focus(); } });
        document.getElementById('loginPassword').addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); handleLogin(); } });
        /* keep the session when a sidebar link is opened in a new tab (same browser storage) */
        /* a login lasts only for this browser session: a fresh browser open shows the login page.
           sessionStorage is copied into tabs opened from this one, so "open in new tab" keeps the login */
        if (sessionStorage.getItem('rkr_session') !== '1') { localStorage.removeItem('rkr_auth'); localStorage.removeItem('rkr_user'); }
        const __rkrAuthOk = sessionStorage.getItem('rkr_session') === '1' && localStorage.getItem('rkr_auth') === 'true' && !!localStorage.getItem('rkr_user') && !!localStorage.getItem('rkr_token');
        new MutationObserver(function () {
            if (document.getElementById('appWrapper').style.display !== 'none' && localStorage.getItem('rkr_auth') === 'true') sessionStorage.setItem('rkr_session', '1');
        }).observe(document.getElementById('appWrapper'), { attributes: true, attributeFilter: ['style'] });
        document.getElementById('loginOverlay').style.display = __rkrAuthOk ? 'none' : 'flex';
        document.getElementById('appWrapper').style.display = __rkrAuthOk ? 'block' : 'none';
        if (__rkrAuthOk) {
            const __u = localStorage.getItem('rkr_user');
            const __name = localStorage.getItem('rkr_name') || __u;
            document.getElementById('topbarUserName').textContent = __name;
            const __av = document.getElementById('topbarUserInitials'); if (__av) __av.textContent = getUserInitials(__name);
            /* open the section named in the link (#tab-name) once the page is ready */
            document.addEventListener('DOMContentLoaded', () => setTimeout(() => {
                const __t = location.hash.slice(1);
                if (/^[a-z-]+$/.test(__t) && document.querySelector('.sidebar-menu a[data-tab="' + __t + '"]') && typeof switchTab === 'function') switchTab(__t);
            }, 300));
        }
        setTimeout(() => document.getElementById('loginUserId').focus(), 50);

        // ==============================
        //  LOGIN FIELDS — password masking/reveal + button success ripple
        // ==============================
        (function initLoginFields() {
            const passFieldWrap = document.getElementById('ffPassField');
            const passInput = document.getElementById('loginPassword');
            const sendBtn = document.getElementById('loginBtn');
            if (!passFieldWrap || !passInput) return;

            window.__ffOnLoginSuccess = function () {
                const r = sendBtn.getBoundingClientRect();
                sendBtn.style.setProperty('--hx', Math.round(r.width * 0.6) + 'px');
                sendBtn.classList.add('done');
            };
            window.__ffOnLoginFail = function () {
                sendBtn.classList.remove('done');
            };
            window.__ffReset = function () {
                passFieldWrap.classList.remove('inside');
                sendBtn.classList.remove('done');
            };
        })();
