import { timingSafeEqual } from "node:crypto";
import NextAuth from "next-auth";
import MicrosoftEntraID from "next-auth/providers/microsoft-entra-id";
import Credentials from "next-auth/providers/credentials";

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

const sharedLoginEmail = (process.env.HVAC_SHARED_LOGIN_EMAIL ?? "marketing@hvacrecruitment.com").trim().toLowerCase();
const sharedLoginPassword = process.env.HVAC_SHARED_LOGIN_PASSWORD;

const isAdminEmail = (email?: string | null) =>
  Boolean(email && (adminEmails.has(email.toLowerCase()) || email.toLowerCase() === sharedLoginEmail));

export const { handlers, auth, signIn, signOut } = NextAuth({
  providers: [
    ...(isSingleTenantIssuer
      ? [
          MicrosoftEntraID({
            clientId: process.env.AUTH_MICROSOFT_ENTRA_ID_ID,
            clientSecret: process.env.AUTH_MICROSOFT_ENTRA_ID_SECRET,
            issuer,
          }),
        ]
      : []),
    Credentials({
      id: "marketing",
      name: "Marketing shared access",
      credentials: {
        email: { label: "Email", type: "email" },
        password: { label: "Password", type: "password" },
      },
      async authorize(credentials) {
        const email = String(credentials?.email ?? "").trim().toLowerCase();
        const password = String(credentials?.password ?? "");
        if (!sharedLoginPassword || email !== sharedLoginEmail || !password) return null;
        const expected = Buffer.from(sharedLoginPassword);
        const supplied = Buffer.from(password);
        if (expected.length !== supplied.length || !timingSafeEqual(expected, supplied)) return null;
        return { id: "marketing-shared", email: sharedLoginEmail, name: "Marketing team" };
      },
    }),
  ],
  pages: {
    signIn: "/login",
  },
  session: {
    strategy: "jwt",
  },
  callbacks: {
    async signIn({ user, account }) {
      if (account?.provider === "marketing") return Boolean(sharedLoginPassword && user.email?.toLowerCase() === sharedLoginEmail);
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

