DATABASE SETUP (PostgreSQL on Netlify)

Files
- schema.sql       : all tables (users, sessions, settings, print history, records, audit log)
- seed-users.sql   : the 17 users with starting passwords (hashes only, no plain passwords)

Steps
1. Netlify dashboard > your site > add the Neon / Netlify DB extension (name may differ slightly).
   This creates the database and sets the connection variable (NETLIFY_DATABASE_URL).
2. Open that database's SQL editor.
3. Run schema.sql (whole file).
4. Run seed-users.sql (whole file). Expect 17 rows at the end.
5. Deploy the site with Git or the Netlify CLI (not the plain folder drop), because the
   login functions in netlify/functions must be deployed.

Rules
- Only the administrator (5116) can add users and reset another user's password without the old password.
- Other users change their own password only with the old password.
- Starting passwords: 5116 = 9677, others = their User ID. Change them after first login.
- No user list or passwords are kept in the browser files.

What is stored in the database
- app_users, app_sessions, app_user_settings (font, preview, custom preset, print history), audit_log.
- barcode_records and print_history tables exist, but Manual Entry / Excel rows are not written
  to them yet (that needs the app's own functions changed).

Admin actions (5116 only)
- Change own password: Password button > Change Password (old password needed).
  After a change, the old password stops working and the account is signed out on the other devices.
- Reset User Password: any user, no old password. The user is signed out everywhere.
- Add User and Delete User. The administrator account cannot be deleted. Deleting a user removes
  their settings and print history too; the audit_log keeps a record of the deletion.
