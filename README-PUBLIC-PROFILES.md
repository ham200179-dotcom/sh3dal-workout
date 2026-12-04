# Ruby fit — Public profiles setup

## 1) Add your Publishable key
Open `config.js` and paste the Supabase **Publishable** key into `SUPABASE_ANON_KEY`.
Use only the Publishable/anon key in frontend code. Never use the `service_role` or secret key.

## 2) Run the new SQL
In Supabase → SQL Editor, create a new query, paste all of `supabase-public-profiles.sql`, and click Run.
This script adds `profiles` and `profile_state` and configures public access to the `exercise-images` bucket. It does not drop the earlier tables.

## 3) Deploy
Upload the contents of this project folder to the same GitHub repository and let Vercel deploy it.

## How it works
- The site starts with a profile picker; visitors can create, enter, or delete profiles.
- Each profile has separate Leg Day sessions, Custom templates, active sessions, history, and images.
- Changes are saved locally immediately and synchronized to Supabase when online.
- Images embedded in saved exercise data are uploaded to the public `exercise-images` bucket and stored as public URLs.

## Important public-access warning
There is no login, password, PIN, or owner-only permission. Anyone with the website link can view, create, rename through future UI updates, edit, and delete profile data. Anyone can also delete any profile and its associated data. Do not put private or sensitive information here. Supabase's public key is expected in the browser; the database policies intentionally allow unrestricted public access to these tables and this bucket.

The old auth-based tables are left untouched. This version uses the new `profiles` and `profile_state` tables.
