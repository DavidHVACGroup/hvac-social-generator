# Microsoft 365 sign-in setup

The app uses Microsoft Entra ID for sign-in. It does not create local passwords
or store users in a database. Access is limited to staff whose email matches a
consultant in `data/consultants.ts` or an address in `HVAC_ADMIN_EMAILS`.

The Entra app registration should be configured as **Accounts in any
organisational directory (Any Microsoft Entra ID tenant – Multitenant)**. The
app then uses a tenant-specific sign-in provider for each of the three approved
company tenants, and validates the `tid` claim against that provider's tenant ID.

## 1. App registration and redirect URIs

Create one Web app registration in the HVAC tenant, then add all six redirect
URIs below. Each provider has its own callback path.

Local development:

- `http://localhost:3000/api/auth/callback/microsoft-entra-hvac`
- `http://localhost:3000/api/auth/callback/microsoft-entra-fmhvac`
- `http://localhost:3000/api/auth/callback/microsoft-entra-apacfm`

Production:

- `https://socials.hvacrecruitment.com/api/auth/callback/microsoft-entra-hvac`
- `https://socials.hvacrecruitment.com/api/auth/callback/microsoft-entra-fmhvac`
- `https://socials.hvacrecruitment.com/api/auth/callback/microsoft-entra-apacfm`

The redirect URIs must exactly match the app's domain and provider callback
paths. Copy the Application (client) ID, create a client secret, and copy its
value before leaving the page. Ask each tenant admin to grant consent for the
app as directed by HVAC IT/OES.

## 2. Configure local development and Vercel

Copy `.env.example` to `.env.local` and fill in the values from Entra. Add the
same variables in Vercel for the required environments, using a separate
`AUTH_SECRET` for production.

- `AUTH_SECRET`: generate with `npx auth secret`.
- `AUTH_MICROSOFT_ENTRA_ID_ID`: the app registration's Application (client) ID.
- `AUTH_MICROSOFT_ENTRA_ID_SECRET`: the client secret **value**.
- `AUTH_MICROSOFT_ENTRA_ID_HVAC_TENANT_ID`: HVAC tenant's Directory (tenant) ID.
- `AUTH_MICROSOFT_ENTRA_ID_FMHVAC_TENANT_ID`: FM & HVAC tenant's Directory ID.
- `AUTH_MICROSOFT_ENTRA_ID_APACFM_TENANT_ID`: APAC FM tenant's Directory ID.
- `HVAC_ADMIN_EMAILS`: comma-separated work email addresses for app admins.

Keep `.env.local` private and out of GitHub. Do not put the client secret in an
email, source file, or chat. Share it through the organisation's approved
password manager or secure secret-sharing service.

The sign-in requests only `openid`, `profile`, and `email`. It does not request
Microsoft Graph `User.Read` or fetch Microsoft profile photos.

## 3. Manage staff profiles

Admins maintain consultant names, work emails, phone numbers and image paths in
`data/consultants.ts`; headshots belong in `public/assets/consultants/`. A staff
account must have an exact matching email in that list to sign in. Admins added
in `HVAC_ADMIN_EMAILS` can sign in without a consultant card.

When a consultant signs in, their profile appears in the app and is selected by
default. The Consultant selector remains available so marketing can make a post
for another consultant. Profile edits require a code change and redeployment;
there is no self-service profile editor or database in this first version.
