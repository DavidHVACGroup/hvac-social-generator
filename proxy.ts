import { auth } from "@/auth";

const localPreviewEnabled = process.env.NODE_ENV === "development" && process.env.HVAC_LOCAL_PREVIEW === "true";

export default auth((request) => {
  if (localPreviewEnabled) return;
  if (request.auth?.user?.email || request.nextUrl.pathname === "/login") return;

  const loginUrl = new URL("/login", request.nextUrl.origin);
  loginUrl.searchParams.set("callbackUrl", request.nextUrl.pathname);
  return Response.redirect(loginUrl);
});

export const config = {
  matcher: ["/((?!api/auth|_next/static|_next/image|assets/|favicon.ico).*)"],
};
