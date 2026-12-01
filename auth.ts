import NextAuth from "next-auth";
import MicrosoftEntraID from "next-auth/providers/microsoft-entra-id";

import { consultants } from "@/data/consultants";

const issuer = process.env.AUTH_MICROSOFT_ENTRA_ID_ISSUER;
const isSingleTenantIssuer = Boolean(
  issuer &&
    /^https:\/\/login\.microsoftonline\.com\/[0-9a-f-]+\/v2\.0$/i.test(issuer),
);
const adminEmails = new Set(
  (process.env.HVAC_ADMIN_EMAILS ?? "")
    .split(",")
    .map((email) => email.trim().toLowerCase())
    .filter(Boolean),
);

const consultantForEmail = (email?: string | null) => {
  if (!email) return undefined;
  const normalizedEmail = email.toLowerCase();
  return consultants.find(
    (consultant) =>
      consultant.id !== "default" &&
      consultant.email.toLowerCase() === normalizedEmail,
  );
};

const isAdminEmail = (email?: string | null) =>
  Boolean(email && adminEmails.has(email.toLowerCase()));

export const { handlers, auth, signIn, signOut } = NextAuth({
  providers: isSingleTenantIssuer
    ? [
        MicrosoftEntraID({
          clientId: process.env.AUTH_MICROSOFT_ENTRA_ID_ID,
          clientSecret: process.env.AUTH_MICROSOFT_ENTRA_ID_SECRET,
          issuer,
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
    async signIn({ user }) {
      if (!isSingleTenantIssuer || !user.email) return false;
      return isAdminEmail(user.email) || Boolean(consultantForEmail(user.email));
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
