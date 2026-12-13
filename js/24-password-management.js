/* Login check and password management (Netlify Functions + Netlify Blobs).
   Passwords are checked and stored on the server only; nothing secret is kept in this file.
   Exposes:
     window.rkrLogin(userId, password)      -> true/false (used by the login in js/02-login.js)
     window.rkrPasswords                    -> change own password, admin reset, admin add user */
(function () {
    const ENDPOINT = '/.netlify/functions/auth';

    async function post(data) {
        let res, json;
        try {
            res = await fetch(ENDPOINT, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) });
            json = await res.json().catch(() => ({}));
        } catch (e) {
            throw new Error('Cannot reach the server. Check your internet connection.');
        }
        if (!res.ok || !json.ok) throw new Error(json.error || 'Something went wrong');
        return json;
    }
    const token = () => localStorage.getItem('rkr_token') || '';

    window.rkrLogin = async function (userId, password) {
        try {
            const r = await post({ action: 'login', code: userId, password: password });
            localStorage.setItem('rkr_token', r.token);
            localStorage.setItem('rkr_name', r.name || userId);
            localStorage.setItem('rkr_is_admin', r.is_admin ? '1' : '0');
            return true;
        } catch (e) {
            return false;
        }
    };

    window.rkrPasswords = {
        configured: true,

        /* Any logged-in user: the old password must be correct. */
        async changeOwnPassword(oldPassword, newPassword) {
            await post({ action: 'change_password', token: token(), oldPassword, newPassword });
            return true;
        },

        /* Administrator (5116) only: reset any user's password, no old password needed. */
        async adminResetPassword(targetCode, newPassword) {
            return post({ action: 'admin_reset_password', token: token(), target_code: String(targetCode), new_password: newPassword });
        },

        /* Administrator (5116) only: add a new user. Email is not used. */
        async adminCreateUser(employeeCode, displayName, password) {
            return post({ action: 'admin_add_user', token: token(), employee_code: String(employeeCode), display_name: displayName, password: password });
        },

        /* Administrator (5116) only: delete a user account (the administrator account cannot be deleted). */
        async adminDeleteUser(targetCode) {
            return post({ action: 'admin_delete_user', token: token(), target_code: String(targetCode) });
        },

        /* Email reset is not available in the Netlify version (no mail service set up). */
        async forgotPassword() {
            throw new Error('Forgot Password by email is not available. Use Reset User Password instead.');
        }
    };
})();
