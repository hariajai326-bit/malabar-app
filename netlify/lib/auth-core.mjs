// Login, password, user and settings logic. Runs on the server only, using the PostgreSQL database.
// db: an object with  await db.query(sqlText, paramsArray) -> array of rows
import { pbkdf2Sync, randomBytes, randomUUID, timingSafeEqual } from 'node:crypto';

const SESSION_HOURS = 12;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const CODE = /^[A-Za-z0-9]{2,20}$/;
const SETTING_KEYS = ['rkr_selected_font', 'rkr_preview_cols', 'rkr_preview_shape_v2', 'rkr_custom_preset', 'rkr_print_history'];
const MAX_VALUE = 900 * 1024;

const hashPw = (pw, salt) => pbkdf2Sync(pw, salt, 100000, 32, 'sha256').toString('hex');
const makePw = (pw) => { const salt = randomBytes(16).toString('hex'); return { salt, hash: hashPw(pw, salt) }; };
function checkPw(user, pw) {
  if (!user || typeof pw !== 'string') return false;
  const a = Buffer.from(hashPw(pw, user.password_salt), 'hex');
  const b = Buffer.from(user.password_hash, 'hex');
  return a.length === b.length && timingSafeEqual(a, b);
}

async function findUser(db, code) {
  const rows = await db.query('select employee_code, display_name, password_salt, password_hash, is_admin from app_users where employee_code = $1', [code]);
  return rows[0] || null;
}

// returns {code, is_admin} for a valid, unexpired session token, else null
async function session(db, token) {
  if (!UUID.test(String(token || ''))) return null;
  const rows = await db.query(
    `select u.employee_code, u.is_admin from app_sessions s join app_users u on u.employee_code = s.employee_code
     where s.token = $1 and s.expires_at > now()`, [token]);
  return rows[0] ? { code: rows[0].employee_code, is_admin: rows[0].is_admin } : null;
}

async function audit(db, actor, action, target) {
  await db.query('insert into audit_log (actor_code, action, target_code) values ($1, $2, $3)', [actor, action, target || null]);
}

export async function handleAuth(body, db) {
  const fail = (status, error) => ({ status, body: { ok: false, error } });
  const action = body && body.action;

  if (action === 'login') {
    const code = String(body.code || '').trim();
    const user = CODE.test(code) ? await findUser(db, code) : null;
    if (!user || !checkPw(user, body.password)) return fail(401, 'Invalid User ID or password');
    await db.query('delete from app_sessions where expires_at < now()', []);
    const token = randomUUID();
    await db.query("insert into app_sessions (token, employee_code, expires_at) values ($1, $2, now() + ($3 || ' hours')::interval)",
                   [token, code, String(SESSION_HOURS)]);
    return { status: 200, body: { ok: true, token, code, name: user.display_name, is_admin: user.is_admin } };
  }

  const me = await session(db, body.token);
  if (!me) return fail(401, 'Please log in again');

  if (action === 'change_password') {
    const user = await findUser(db, me.code);
    if (!checkPw(user, body.oldPassword)) return fail(403, 'Old password is incorrect');
    if (typeof body.newPassword !== 'string' || body.newPassword.length < 6) return fail(400, 'New password must be at least 6 characters');
    const p = makePw(body.newPassword);
    await db.query('update app_users set password_salt = $2, password_hash = $3 where employee_code = $1', [me.code, p.salt, p.hash]);
    await db.query('delete from app_sessions where employee_code = $1 and token <> $2', [me.code, body.token]);
    await audit(db, me.code, 'password_changed', me.code);
    return { status: 200, body: { ok: true } };
  }

  if (action === 'admin_reset_password') {
    if (!me.is_admin) return fail(403, 'Only the administrator can do this');
    const target = String(body.target_code || '').trim();
    if (!(await findUser(db, target))) return fail(404, 'User not found');
    if (typeof body.new_password !== 'string' || body.new_password.length < 6) return fail(400, 'New password must be at least 6 characters');
    const p = makePw(body.new_password);
    await db.query('update app_users set password_salt = $2, password_hash = $3 where employee_code = $1', [target, p.salt, p.hash]);
    await db.query('delete from app_sessions where employee_code = $1', [target]);
    await audit(db, me.code, 'admin_reset', target);
    return { status: 200, body: { ok: true } };
  }

  if (action === 'admin_add_user') {
    if (!me.is_admin) return fail(403, 'Only the administrator can do this');
    const newCode = String(body.employee_code || '').trim();
    if (!CODE.test(newCode)) return fail(400, 'User ID must be 2-20 letters or digits');
    if (await findUser(db, newCode)) return fail(409, 'This User ID already exists');
    if (typeof body.password !== 'string' || body.password.length < 6) return fail(400, 'Password must be at least 6 characters');
    const name = String(body.display_name || '').trim() || newCode;
    const p = makePw(body.password);
    await db.query('insert into app_users (employee_code, display_name, password_salt, password_hash, is_admin) values ($1, $2, $3, $4, false)',
                   [newCode, name, p.salt, p.hash]);
    await audit(db, me.code, 'user_added', newCode);
    return { status: 200, body: { ok: true, employee_code: newCode } };
  }

  if (action === 'admin_delete_user') {
    if (!me.is_admin) return fail(403, 'Only the administrator can do this');
    const target = String(body.target_code || '').trim();
    if (target === me.code) return fail(400, 'The administrator cannot delete their own account');
    const user = await findUser(db, target);
    if (!user) return fail(404, 'User not found');
    if (user.is_admin) return fail(400, 'The administrator account cannot be deleted');
    await db.query('delete from app_users where employee_code = $1', [target]);   // removes its sessions, settings and history too
    await audit(db, me.code, 'user_deleted', target);
    return { status: 200, body: { ok: true } };
  }

  return fail(400, 'Unknown action');
}

// per-user settings (font, preview, custom preset, print history mirror)
export async function handleData(body, db) {
  const fail = (status, error) => ({ status, body: { ok: false, error } });
  const me = await session(db, body.token);
  if (!me) return fail(401, 'Please log in again');

  if (body.action === 'data_get') {
    const rows = await db.query('select setting_key, setting_value from app_user_settings where employee_code = $1', [me.code]);
    const data = {};
    for (const r of rows) data[r.setting_key] = r.setting_value;
    return { status: 200, body: { ok: true, data } };
  }
  if (body.action === 'data_set') {
    if (!SETTING_KEYS.includes(body.key)) return fail(400, 'Not an allowed key');
    if (typeof body.value !== 'string' || body.value.length > MAX_VALUE) return fail(400, 'Value too large or invalid');
    await db.query(`insert into app_user_settings (employee_code, setting_key, setting_value) values ($1, $2, $3)
                    on conflict (employee_code, setting_key) do update set setting_value = excluded.setting_value`,
                   [me.code, body.key, body.value]);
    return { status: 200, body: { ok: true } };
  }
  return fail(400, 'Unknown action');
}
