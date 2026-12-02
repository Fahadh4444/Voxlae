-- One workspace for every account. Retain legacy role/profile rows so this transition
-- does not delete previous work, and preserve setup status for existing creators.
INSERT INTO user_roles (user_id, role, status, verification_status)
SELECT user_id, 'INFLUENCER', 'INCOMPLETE', 'VERIFIED'
FROM users
ON CONFLICT (user_id, role) DO NOTHING;

UPDATE users AS u
SET active_role = 'INFLUENCER',
    onboarding_completed = (ur.status = 'ACTIVE')
FROM user_roles AS ur
WHERE ur.user_id = u.user_id AND ur.role = 'INFLUENCER'
  AND (u.active_role IS DISTINCT FROM 'INFLUENCER'
       OR u.onboarding_completed IS DISTINCT FROM (ur.status = 'ACTIVE'));
