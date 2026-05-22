import { auth } from "@/auth";
import { NextResponse } from "next/server";

export default auth((req) => {
  const session = req.auth;
  const isLoggedIn = !!session;
  const pathname = req.nextUrl.pathname;
  const isAuthRoute = pathname === "/login";
  const isApiAuthRoute = pathname.startsWith("/api/auth");

  if (isAuthRoute && isLoggedIn) {
    return NextResponse.redirect(new URL("/home", req.url));
  }

  if (!isLoggedIn && !isAuthRoute && !isApiAuthRoute) {
    return NextResponse.redirect(new URL("/login", req.url));
  }
});

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico).*)",
  ],
};
