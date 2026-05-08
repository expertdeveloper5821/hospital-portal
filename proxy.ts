import { auth } from "@/lib/auth";
import { NextResponse } from "next/server";
import type { UserRoleType } from "@/models/User";

// ── Route → required role map ─────────────────────────────────────────────────
// Order matters: more-specific prefixes must come before shorter ones.

const PROTECTED_ROUTES: { prefix: string; role: UserRoleType }[] = [
  { prefix: "/admin", role: "SUPER_ADMIN" },
  { prefix: "/doctor", role: "DOCTOR" },
  { prefix: "/reception", role: "RECEPTIONIST" },
  { prefix: "/lab", role: "LAB_ASSISTANT" },
  { prefix: "/pharmacy", role: "CHEMIST" },
  { prefix: "/nurse", role: "NURSE" },
  { prefix: "/patient", role: "PATIENT" },
];

// Paths that are always reachable without authentication
const PUBLIC_PATHS = ["/login", "/unauthorized"];

// ── Middleware ────────────────────────────────────────────────────────────────

export default auth((req) => {
  const { pathname } = req.nextUrl;
  const isLoggedIn = !!req.auth;
  const userRole = req.auth?.user?.role as UserRoleType | undefined;

  // 1. Always allow public paths
  const isPublic = PUBLIC_PATHS.some((p) => pathname.startsWith(p));
  if (isPublic) {
    // Bounce already-authenticated users away from /login
    if (isLoggedIn && pathname.startsWith("/login")) {
      return NextResponse.redirect(new URL("/dashboard", req.url));
    }
    return NextResponse.next();
  }

  // 2. Redirect unauthenticated users to login
  if (!isLoggedIn) {
    const loginUrl = new URL("/login", req.url);
    loginUrl.searchParams.set("callbackUrl", pathname);
    return NextResponse.redirect(loginUrl);
  }

  // 3. Check role-restricted sections
  const matched = PROTECTED_ROUTES.find((r) => pathname.startsWith(r.prefix));
  if (matched && userRole !== matched.role) {
    return NextResponse.redirect(new URL("/unauthorized", req.url));
  }

  return NextResponse.next();
});

export const config = {
  matcher: [
    /*
     * Match all request paths except:
     *  - _next/static  (static files)
     *  - _next/image   (image optimisation)
     *  - favicon.ico
     *  - /api routes   (protected individually in route handlers)
     *  - public assets (svg, png, jpg, …)
     */
    "/((?!_next/static|_next/image|favicon.ico|api|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)",
  ],
};
