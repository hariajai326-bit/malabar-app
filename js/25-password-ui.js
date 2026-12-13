/* Password buttons + dialog.
   Change Password: every user (old password must be correct).
   Forgot Password and Reset another user's password: administrator 5116 only.
   Uses window.rkrPasswords from js/24-password-management.js. Login and other functions are not changed. */
(function () {

    const fab = document.createElement('button');
    fab.id = 'pwdFab';
    fab.type = 'button';
    fab.textContent = 'Password';
    fab.title = 'Change password';
    document.body.appendChild(fab);

    const ov = document.createElement('div');
    ov.id = 'pwdOverlay';
    ov.innerHTML =
        '<div class="pwd-panel">' +
        '<h3>Change Password</h3>' +
        '<input id="pwdOld" type="password" placeholder="Current (old) password">' +
        '<input id="pwdNew" type="password" placeholder="New password (min 6 characters)">' +
        '<input id="pwdNew2" type="password" placeholder="Confirm new password">' +
        '<button class="pwd-btn" id="pwdChangeBtn" type="button">Change Password</button>' +
        '<div id="pwdAdmin" style="display:none">' +
        '<h4>Administrator only</h4>' +
        '<input id="pwdTarget" type="text" placeholder="User ID to reset (e.g. 3984)">' +
        '<input id="pwdTargetNew" type="password" placeholder="New password for that user (min 6)">' +
        '<button class="pwd-btn" id="pwdResetBtn" type="button">Reset User Password</button>' +
        '<button class="pwd-btn alt" id="pwdForgotBtn" type="button">Forgot Password (email link)</button>' +
        '<h4>Delete a user</h4>' +
        '<input id="pwdDelCode" type="text" placeholder="User ID to delete">' +
        '<button class="pwd-btn alt" id="pwdDelBtn" type="button">Delete User</button>' +
        '<h4>Add a new user</h4>' +
        '<input id="pwdNewCode" type="text" placeholder="New User ID (e.g. 5800)">' +
        '<input id="pwdNewName" type="text" placeholder="Name (e.g. RAVI.K)">' +
        '<input id="pwdNewPw" type="password" placeholder="Initial password (min 6)">' +
        '<input id="pwdNewEmail" type="email" placeholder="Email (optional, default ID@malabar.com)">' +
        '<button class="pwd-btn" id="pwdAddBtn" type="button">Add User</button>' +
        '</div>' +
        '<div class="pwd-msg" id="pwdMsg"></div>' +
        '<button class="pwd-btn alt" id="pwdCloseBtn" type="button">Close</button>' +
        '</div>';
    document.body.appendChild(ov);

    const $ = (id) => document.getElementById(id);
    const isAdmin = () => localStorage.getItem('rkr_is_admin') === '1';

    function say(text, ok) {
        const m = $('pwdMsg');
        m.textContent = text;
        m.className = 'pwd-msg ' + (ok ? 'ok' : 'err');
    }
    function service() {
        if (!window.rkrPasswords || !window.rkrPasswords.configured) {
            say('Password service is not set up yet (Supabase keys needed).', false);
            return null;
        }
        return window.rkrPasswords;
    }
    async function run(fn, okText) {
        const svc = service();
        if (!svc) return;
        try {
            await fn(svc);
            say(okText, true);
        } catch (e) {
            say(e && e.message ? e.message : 'Something went wrong', false);
        }
    }

    fab.addEventListener('click', function () {
        $('pwdAdmin').style.display = isAdmin() ? 'block' : 'none';
        say('', true);
        ov.style.display = 'flex';
    });
    $('pwdCloseBtn').addEventListener('click', function () { ov.style.display = 'none'; });
    ov.addEventListener('click', function (e) { if (e.target === ov) ov.style.display = 'none'; });

    $('pwdChangeBtn').addEventListener('click', function () {
        const oldPw = $('pwdOld').value, newPw = $('pwdNew').value, newPw2 = $('pwdNew2').value;
        if (!oldPw) return say('Enter your current (old) password', false);
        if (newPw.length < 6) return say('New password must be at least 6 characters', false);
        if (newPw !== newPw2) return say('New passwords do not match', false);
        run((svc) => svc.changeOwnPassword(oldPw, newPw), 'Password changed successfully');
    });

    $('pwdResetBtn').addEventListener('click', function () {
        const target = $('pwdTarget').value.trim(), pw = $('pwdTargetNew').value;
        if (!isAdmin()) return say('Only the administrator can do this', false);
        if (!target) return say('Enter the User ID', false);
        if (pw.length < 6) return say('New password must be at least 6 characters', false);
        run((svc) => svc.adminResetPassword(target, pw), 'Password reset for user ' + target);
    });

    $('pwdDelBtn').addEventListener('click', function () {
        const code = $('pwdDelCode').value.trim();
        if (!isAdmin()) return say('Only the administrator can do this', false);
        if (!code) return say('Enter the User ID to delete', false);
        if (!window.confirm('Delete user ' + code + '? This cannot be undone.')) return;
        run((svc) => svc.adminDeleteUser(code), 'User ' + code + ' deleted');
    });

    $('pwdAddBtn').addEventListener('click', function () {
        const code = $('pwdNewCode').value.trim(), name = $('pwdNewName').value.trim();
        const pw = $('pwdNewPw').value, email = $('pwdNewEmail').value.trim();
        if (!isAdmin()) return say('Only the administrator can do this', false);
        if (!/^[A-Za-z0-9]{2,20}$/.test(code)) return say('User ID must be 2-20 letters or digits', false);
        if (pw.length < 6) return say('Initial password must be at least 6 characters', false);
        run((svc) => svc.adminCreateUser(code, name || code, pw, email), 'User ' + code + ' added');
    });

    $('pwdForgotBtn').addEventListener('click', function () {
        if (!isAdmin()) return say('Only the administrator can do this', false);
        run((svc) => svc.forgotPassword(location.href.split('#')[0]), 'Reset link sent to your email');
    });

    /* show the Password button only while the app is open (after login) */
    const wrapper = document.getElementById('appWrapper');
    function syncFab() { fab.style.display = wrapper.style.display === 'none' ? 'none' : 'block'; }
    if (wrapper) new MutationObserver(syncFab).observe(wrapper, { attributes: true, attributeFilter: ['style'] });
    syncFab();
})();
