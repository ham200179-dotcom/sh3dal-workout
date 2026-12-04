# Ruby fit – Supabase cloud setup

## 1. Add your public key
Open `config.js` and paste your Supabase **Publishable key** into `SUPABASE_ANON_KEY`.
Do not use a Secret key, service_role key, or database password.

The Project URL is already filled in:
`https://hjbfgyovadrqujybjeaf.supabase.co`

## 2. Create the database and image bucket
In Supabase Dashboard, open **SQL Editor → New query**, paste all of `supabase-setup.sql`, and run it.

This creates:
- `sessions` for Leg Day sessions
- `user_state` for Custom plans, active sessions, and Custom history
- `exercise-images` Storage bucket for photos
- RLS policies to keep workout records private to each authenticated account

The exercise image bucket is public for display by URL. Upload, update, and delete are restricted to the authenticated user's own folder.

## 3. Deploy
Upload the updated project files to your existing GitHub repository, preserving the `assets` folder, then let Vercel deploy.

## 4. First login and migration
Open the site and create an account or sign in. On first login, the app uploads locally stored Leg Day sessions and Custom plans/history to Supabase. It does not intentionally clear Local Storage.

Keep the original browser data until you have checked the history and photos on another device.

## Notes
- The app still keeps a local copy for offline continuity.
- Cloud sync requires a successful Supabase connection and the SQL setup above.
- Custom photos are copied to Supabase Storage during sync. The local browser copy is retained.
- Configure Supabase Auth email confirmation and redirect URLs for your deployed Vercel domain in Authentication settings.
