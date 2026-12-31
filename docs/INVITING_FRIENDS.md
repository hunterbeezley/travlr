# Inviting friends

Reading is open to everyone. Accounts are by invitation until Travlr goes fully public.

## One-time setup

**Supabase**
1. Authentication → Sign In / Providers: turn off "Allow new users to sign up". The app no longer has a sign-up form, but only this setting stops accounts being created another way.
2. Authentication → URL Configuration: check the Site URL is the live site, and add `https://<live site>/set-password` to the redirect URLs.

**Feedback**
1. Create a **private** repository, for example `travlr-feedback`.
2. Create a fine-grained GitHub token for that repository only, with Issues set to read and write.
3. In Vercel, set `GITHUB_TOKEN` to it and `GITHUB_FEEDBACK_REPO` to the repository's name. Remove `GITHUB_REPO`, which is no longer used, then redeploy.

Feedback isn't sent unless GitHub says the repository is private.

## Inviting someone

1. Supabase → Authentication → Users → Invite user, and enter their email.
2. They open the link, choose a password, and pick a username before writing their first story.

If a link has expired, they can choose "Forgot your password?" on the sign-in page.

Supabase's built-in email is heavily limited and meant for testing. Send yourself an invite first. If emails don't arrive, set up your own sender under Authentication → Emails.

Only invite people who are 13 or older. The sign-up form used to ask for a date of birth, and invites don't.
