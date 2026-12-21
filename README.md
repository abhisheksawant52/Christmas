# Godrej Nest Christmas registration

The registration site stores entries in the connected Supabase Postgres database. The same project also runs locally with the Supabase environment variables.

1. In the connected Supabase project, open **SQL Editor** and run `supabase/schema.sql` once.
2. Copy `.env.example` to `.env` and set `ADMIN_PASSWORD`, `SUPABASE_URL`, and `SUPABASE_SERVICE_ROLE_KEY`.
3. In PowerShell, set those three environment variables for this session, then run `node server.js` and open `http://localhost:3000`.
4. Open `http://localhost:3000/admin.html` to sign in, review the live list, add or edit child records, download CSV, or use **Print / Save PDF**. Admin changes are saved to Supabase immediately. In the print dialog, choose **Save as PDF** to download the formatted kids list. The list refreshes every 30 seconds and also has a Refresh button.

On Vercel, the connected Supabase integration already provides `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY` for Preview and Production. Add a private `ADMIN_PASSWORD` environment variable in Vercel Project Settings, then redeploy. Do not use the service-role key in browser code or commit it to Git.
