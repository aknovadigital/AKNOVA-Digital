# AKNOVA Business Manager

Private owner-only admin workspace for the AKNOVA Digital website.

## Current setup
- Public AKNOVA website remains in the repository root.
- Admin route: `/admin/`
- Supabase JS v2 is loaded from CDN.
- Database schema and Row Level Security policies: `schema.sql`
- Browser configuration template: `config.example.js`

## Required setup before login works
1. Create a **new Supabase project dedicated to AKNOVA**. Do not reuse any client's project.
2. In the new project's SQL Editor, run `schema.sql`.
3. Create the owner login in Supabase Authentication using your private owner email and a strong password.
4. In SQL Editor, insert the Auth user's UUID into the owner profile:
   `insert into public.profiles (id, display_name, role) values ('AUTH-USER-UUID', 'AKNOVA Owner', 'owner');`
5. Copy `config.example.js` to `config.js`, then add the project's Project URL and anon/publishable key.
6. Commit `config.js` only if you accept it being public: the anon key is designed for browser use, but all access must remain protected by RLS. Never add a service_role/secret key.
7. Once the owner login works, disable public signups in Supabase Authentication settings.

## Financial / invoice notes
- Cash, UPI and bank payments are supported.
- Invoice tax settings are intentionally configurable; GST should not be charged or displayed as collected unless AKNOVA is registered and the applicable details are configured.
- Keep source bills and payment evidence for accounting records.
