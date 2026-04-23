import type { NextRequest } from "next/server";
import { jwtVerify } from "jose";
import { NextResponse } from "next/server";
import { SESSION_COOKIE } from "@/lib/constants";

const publicPaths = ["/login", "/invite", "/forgot-password", "/reset-password"];

function getSecret() {
  const secret = process.env.SESSION_SECRET;
  if (!secret) {
    return null;
  }

  return new TextEncoder().encode(secret);
}

export async function middleware(request: NextRequest) {
  const pathname = request.nextUrl.pathname;
  const response = NextResponse.next();

  response.headers.set("x-pathname", pathname);

  if (
    pathname.startsWith("/_next") ||
    pathname.startsWith("/api") ||
    pathname.includes(".")
  ) {
    return response;
  }

  const isPublicPath = publicPaths.some((path) => pathname.startsWith(path));
  const token = request.cookies.get(SESSION_COOKIE)?.value;

  if (!token && !isPublicPath) {
    return NextResponse.redirect(new URL("/login", request.url));
  }

  if (token && getSecret()) {
    try {
      const secret = getSecret();
      if (!secret) {
        throw new Error("Missing secret");
      }

      const { payload } = await jwtVerify(token, secret);
      const role = payload.role as string | undefined;

      if (pathname.startsWith("/admin") && role !== "ADMIN") {
        return NextResponse.redirect(new URL("/dashboard", request.url));
      }

      if (pathname === "/login") {
        return NextResponse.redirect(
          new URL(role === "ADMIN" ? "/admin/clients" : "/dashboard", request.url)
        );
      }
    } catch {
      if (!isPublicPath) {
        return NextResponse.redirect(new URL("/login", request.url));
      }
    }
  }

  return response;
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"]
};
