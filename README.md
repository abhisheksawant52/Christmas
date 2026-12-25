# Godrej Nest Christmas registration

The registration site stores entries in the connected Supabase Postgres database. The same project also runs locally with the Supabase environment variables.

Public registration is currently closed: the homepage hides registration controls, and `POST /api/registrations` returns HTTP 410. Update both the homepage state and API handler before reopening registration.

1. In the connected Supabase project, open **SQL Editor** and run `supabase/schema.sql` once. For an existing installation with the Secret Santa draw table already created, run the updated `supabase/secret_santa_draw.sql` to enable saved sharing status and private draw-reset history.
2. Copy `.env.example` to `.env` and set `ADMIN_PASSWORD`, `SUPABASE_URL`, and `SUPABASE_SERVICE_ROLE_KEY`.
3. In PowerShell, set those three environment variables for this session, then run `node server.js` and open `http://localhost:3000`.
4. Open `http://localhost:3000/admin.html` to sign in, review the live list, add or edit child records, download CSV, or use **Print / Save PDF**. Once registrations are final, generate the Secret Santa draw in the admin dashboard and use **Share pending links on WhatsApp** to open each parent's personalized message in sequence. Opening a parent's WhatsApp chat marks that link shared automatically; this tracks the click, not message delivery. Review and send each message in WhatsApp, and use **Mark to resend** if needed. Progress is saved in Supabase and survives closing the page. Resetting the draw invalidates all links and saves the giver/recipient names and sharing status in private admin history. Each reveal reminds parents to bring a neatly wrapped gift worth at least ₹200. Admin changes are saved to Supabase immediately. In the print dialog, choose **Save as PDF** to download the formatted kids list. The list refreshes every 30 seconds and also has a Refresh button.

On Vercel, the connected Supabase integration already provides `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY` for Preview and Production. Add a private `ADMIN_PASSWORD` environment variable in Vercel Project Settings, then redeploy. Do not use the service-role key in browser code or commit it to Git.
