-- Set the administrator (5116) password to 9677. Run once in the database SQL editor.
update app_users
   set password_salt = '0aee6a7d4dc0e61b251896343d1565a7',
       password_hash = '9222b387198f5457347077358ec2c1522bc51cc7f37f3702805b8964bce0f92f'
 where employee_code = '5116';

-- sign the administrator out everywhere, so the new password is used
delete from app_sessions where employee_code = '5116';

insert into audit_log (actor_code, action, target_code) values ('5116', 'admin_password_set', '5116');

select employee_code, display_name, is_admin from app_users where employee_code = '5116';
