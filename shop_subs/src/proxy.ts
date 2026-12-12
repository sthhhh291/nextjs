import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { ADMIN_COOKIE, isAdminCookieValid } from "@/lib/admin-cookie";

const protectedRoutes = [
  "/",
  "/customers",
  "/cars",
  "/estimates",
  "/parts-order",
  "/print",
  "/schedule",
];

const adminRoutes = [
  "/admin",
  "/reports",
  "/income",
  "/users",
  "/employees",
  "/markups",
];

const matchesRoute = (pathname: string, routes: string[]) =>
  routes.some(
    (route) => pathname === route || pathname.startsWith(`${route}/`),
  );

export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const accessToken = request.cookies.get("access_token")?.value;
  const isAdmin = isAdminCookieValid(
    accessToken,
    request.cookies.get(ADMIN_COOKIE)?.value,
  );

  if (
    (matchesRoute(pathname, protectedRoutes) ||
      matchesRoute(pathname, adminRoutes)) &&
    !accessToken
  ) {
    const loginUrl = new URL("/login", request.url);
    loginUrl.searchParams.set(
      "from",
      `${request.nextUrl.pathname}${request.nextUrl.search}`,
    );
    return NextResponse.redirect(loginUrl);
  }

  if (matchesRoute(pathname, adminRoutes) && !isAdmin) {
    return NextResponse.redirect(new URL("/", request.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    "/",
    "/customers/:path*",
    "/cars/:path*",
    "/estimates/:path*",
    "/parts-order/:path*",
    "/print/:path*",
    "/schedule/:path*",
    "/admin/:path*",
    "/reports/:path*",
    "/income/:path*",
    "/users/:path*",
    "/employees/:path*",
    "/markups/:path*",
  ],
};
