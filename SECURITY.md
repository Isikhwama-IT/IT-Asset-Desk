# Asset Desk access and recovery

Keep Supabase public registration off. Use Authentication → Users to invite staff.
After verifying the person's identity, add their Auth user UUID to
`desk_private.staff` using the Supabase SQL editor. Check the assigned role with
the system owner. Ordinary staff are viewers. Administrator status requires
server-managed app metadata and an enrolled authenticator. Verify the first
administrator's enrollment in person. Store recovery procedures with IT.

## Offboarding

1. Confirm the departing person's Auth UUID. Remove their membership immediately
   using the SQL editor and check that the returned UUID is the intended one.

   ```sql
   delete from desk_private.staff where user_id = '<confirmed UUID>' returning user_id;
   ```

2. Ban the user in Supabase Auth and revoke their sessions. Remove administrator
   privileges and any GitHub, Netlify, Cloudflare or Supabase team access.
3. Rotate any shared credentials the person could access. Verify account denial
   and record the time, operator and ticket. Retain the person's asset and audit
   history.

## Monitoring and recovery

Review Supabase Auth audit logs for failed logins, MFA factor changes and user
creation. Review Netlify function logs for authentication failures, email errors
and activity logging failures. Escalate unfamiliar administrator changes to the
IT owner immediately. Preserve logs and revoke affected accounts.

Confirm backup retention in Supabase Database → Backups. Keep an independent
encrypted export and a separate copy of Storage objects in an IT-controlled
backup location with limited access. Test restoration in an isolated project
with outbound email and integrations disabled. Compare row counts, sample asset
assignments, policies, and role behavior before recording the recovery time
and deleting the temporary environment. Repeat quarterly and after major
schema changes. Never run a restore drill against production.
