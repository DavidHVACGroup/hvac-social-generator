# Microsoft 365 sign-in setup

This version uses Microsoft Entra ID for sign-in. It does not create local
passwords or store users in a database. A signed-in account is allowed when
its email matches a consultant in `data/consultants.ts` or an address in
`HVAC_ADMIN_EMAILS`.

## 1. Register the app in Microsoft Entra

In the Microsoft Entra admin centre, create an App Registration for the HVAC
Social Generator:

1. Choose **Accounts in this organisational directory only** (single tenant).
2. Add a **Web** redirect URI for local development:
   `http://localhost:3000/api/auth/callback/microsoft-entra-id`
3. Add a second **Web** redirect URI for production after choosing the subdomain:
   `https://<chosen-subdomain>/api/auth/callback/microsoft-entra-id`
4. Copy the Application (client) ID and Directory (tenant) ID.
5. Create a client secret and copy its **value** before leaving the page.

The registered redirect URI must exactly match the address used by the app.

## 2. Configure local development

Copy `.env.example` to `.env.local`, then enter the values from Entra:

- `AUTH_SECRET`: generate a unique secret with `npx auth secret`.
- `AUTH_MICROSOFT_ENTRA_ID_ID`: the Application (client) ID.
- `AUTH_MICROSOFT_ENTRA_ID_SECRET`: the client secret value.
- `AUTH_MICROSOFT_ENTRA_ID_ISSUER`: `https://login.microsoftonline.com/<tenant-id>/v2.0`.
- `HVAC_ADMIN_EMAILS`: comma-separated work email addresses for app admins.

Keep `.env.local` private and out of GitHub. For Vercel, add the same values as
project environment variables; use a separate production `AUTH_SECRET`.

## 3. Manage the staff profiles

Admins maintain consultant names, work emails, phone numbers and image paths in
`data/consultants.ts`; headshots belong in `public/assets/consultants/`. An
account must have an exact matching email in that list to sign in. Admins added
in `HVAC_ADMIN_EMAILS` can sign in even if they do not have a consultant card.

When a consultant signs in, their profile appears in the app and is selected by
default. The Consultant selector remains available so marketing can make a post
for another consultant. Profile edits require a code change and redeployment;
there is no self-service profile editor or database in this first version.
