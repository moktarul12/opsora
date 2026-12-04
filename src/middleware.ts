import { auth } from "@/lib/auth";
import { NextResponse } from "next/server";

export default auth((req) => {
  const isLoggedIn = !!req.auth;
  const path = req.nextUrl.pathname;
  const isApp =
    path.startsWith("/dashboard") ||
    path.startsWith("/leads") ||
    path.startsWith("/marketing") ||
    path.startsWith("/inbox") ||
    path.startsWith("/workforce") ||
    path.startsWith("/intelligence") ||
    path.startsWith("/settings") ||
    path.startsWith("/onboarding") ||
    path.startsWith("/plans") ||
    path.startsWith("/manager") ||
    path.startsWith("/facebook") ||
    path.startsWith("/linkedin") ||
    path.startsWith("/social") ||
    path.startsWith("/studio") ||
    path.startsWith("/email");

  if (isApp && !isLoggedIn) {
    const url = new URL("/login", req.nextUrl.origin);
    url.searchParams.set("callbackUrl", path);
    return NextResponse.redirect(url);
  }

  if (isLoggedIn && (path === "/login" || path === "/signup")) {
    return NextResponse.redirect(new URL("/dashboard", req.nextUrl.origin));
  }

  return NextResponse.next();
});

export const config = {
  matcher: [
    "/dashboard/:path*",
    "/leads/:path*",
    "/marketing/:path*",
    "/inbox/:path*",
    "/workforce/:path*",
    "/intelligence/:path*",
    "/settings/:path*",
    "/onboarding/:path*",
    "/plans/:path*",
    "/manager/:path*",
    "/facebook/:path*",
    "/linkedin/:path*",
    "/social/:path*",
    "/studio/:path*",
    "/email/:path*",
    "/login",
    "/signup",
  ],
};
