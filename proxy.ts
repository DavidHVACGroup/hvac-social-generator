import { auth } from "@/auth";

export default auth((request) => {
  if (request.auth?.user?.email || request.nextUrl.pathname === "/login") return;

  const loginUrl = new URL("/login", request.nextUrl.origin);
  loginUrl.searchParams.set("callbackUrl", request.nextUrl.pathname);
  return Response.redirect(loginUrl);
});

export const config = {
  matcher: ["/((?!api/auth|_next/static|_next/image|assets/|favicon.ico).*)"],
};
