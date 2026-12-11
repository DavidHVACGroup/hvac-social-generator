import NextAuth from "next-auth";
import MicrosoftEntraID from "next-auth/providers/microsoft-entra-id";

import { consultants } from "@/data/consultants";

const tenantId = process.env.AUTH_MICROSOFT_ENTRA_ID_HVAC_TENANT_ID;
const clientId = process.env.AUTH_MICROSOFT_ENTRA_ID_ID;
const clientSecret = process.env.AUTH_MICROSOFT_ENTRA_ID_SECRET;
const tenantIdPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const entraConfigured = Boolean(
  tenantId && tenantIdPattern.test(tenantId) && clientId && clientSecret,
);

const adminEmails = new Set(
  (process.env.HVAC_ADMIN_EMAILS ?? "")
    .split(",")
    .map((email) => email.trim().toLowerCase())
    .filter(Boolean),
);

const normalizeEmail = (email?: string | null) => email?.trim().toLowerCase();

const consultantForEmail = (email?: string | null) => {
  const normalizedEmail = normalizeEmail(email);
  if (!normalizedEmail) return undefined;

  return consultants.find(
    (consultant) =>
      consultant.id !== "default" &&
      consultant.email.trim().toLowerCase() === normalizedEmail,
  );
};

const isAdminEmail = (email?: string | null) => {
  const normalizedEmail = normalizeEmail(email);
  return Boolean(normalizedEmail && adminEmails.has(normalizedEmail));
};

const isHvacEmail = (email?: string | null) =>
  normalizeEmail(email)?.endsWith("@hvacrecruitment.com") ?? false;

export const { handlers, auth, signIn, signOut } = NextAuth({
  providers: entraConfigured
    ? [
        MicrosoftEntraID({
          id: "microsoft-entra-id",
          name: "HVAC Recruitment",
          clientId,
          clientSecret,
          issuer: `https://login.microsoftonline.com/${tenantId}/v2.0`,
          authorization: { params: { scope: "openid profile email" } },
          profile(profile) {
            return {
              id: profile.sub,
              name: profile.name ?? null,
              email:
                profile.email ??
                profile.preferred_username ??
                null,
              image: null,
            };
          },
        }),
      ]
    : [],
  pages: {
    signIn: "/login",
  },
  session: {
    strategy: "jwt",
  },
  callbacks: {
    async signIn({ user, profile }) {
      const tokenTenantId = (profile as { tid?: unknown } | undefined)?.tid;
      const email = normalizeEmail(user.email);

      if (
        !entraConfigured ||
        typeof tokenTenantId !== "string" ||
        tokenTenantId.toLowerCase() !== tenantId?.toLowerCase() ||
        !email
      ) {
        return false;
      }

      return isHvacEmail(email);
    },
    async jwt({ token, user }) {
      const email = user?.email ?? token.email;
      const consultant = consultantForEmail(email);

      token.role = isAdminEmail(email) ? "admin" : "staff";
      token.consultantId = consultant?.id ?? null;

      return token;
    },
    async session({ session, token }) {
      if (session.user) {
        session.user.role = token.role === "admin" ? "admin" : "staff";
        session.user.consultantId =
          typeof token.consultantId === "string" ? token.consultantId : null;
      }

      return session;
    },
  },
});
