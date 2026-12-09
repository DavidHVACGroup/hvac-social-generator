# HVAC Microsoft 365 sign-in

This update switches the app login to Microsoft Entra for the HVAC tenant only.
It keeps access restricted to an email listed in `data/consultants.ts` or in
`HVAC_ADMIN_EMAILS`. David's account is listed as the initial app admin in the
example environment file; change that value if a different administrator should
be used.

## Entra app settings

The app uses the Application (client) ID and HVAC Directory (tenant) ID from
Flotek. Configure these Web redirect URIs in the app registration:

- Local: `http://localhost:3000/api/auth/callback/microsoft-entra-id`
- Production: `https://socials.hvacrecruitment.com/api/auth/callback/microsoft-entra-id`

The sign-in requests only `openid profile email` to establish the user's
identity. It does not request Microsoft Graph API access or mailbox, Teams, or
SharePoint permissions.

## Local environment

Add these variables to `.env.local`:

- `AUTH_SECRET`: generate a fresh value with `npx auth secret`.
- `AUTH_MICROSOFT_ENTRA_ID_ID`: the app's client ID.
- `AUTH_MICROSOFT_ENTRA_ID_SECRET`: the client secret **value**.
- `AUTH_MICROSOFT_ENTRA_ID_HVAC_TENANT_ID`: the HVAC directory ID.
- `HVAC_ADMIN_EMAILS`: comma-separated admin email addresses.

Do not put the client secret in source code, GitHub, or chat. Keep `.env.local`
out of Git. Restart `npm run dev` after changing environment values.

Once Microsoft sign-in has been confirmed, remove the obsolete
`HVAC_SHARED_LOGIN_EMAIL` and `HVAC_SHARED_LOGIN_PASSWORD` entries from local
and Vercel environment settings. This update no longer uses shared-password
sign-in. Rotate any credentials exposed in screenshots, including `AUTH_SECRET`.
