import { NextResponse } from "next/server";

import { verifyToken, extractTokenFromHeader } from "@/lib/auth";

import type { NextRequest } from "next/server";

/**
 * Next.js Middleware
 * 認証が不要なパスを除き、すべてのAPIルートでJWT認証を要求する
 */
export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // 認証不要なパス（ログイン・ログアウトAPIは認証不要）
  const publicPaths = ["/api/v1/auth/login", "/api/v1/auth/logout"];

  if (publicPaths.includes(pathname)) {
    return NextResponse.next();
  }

  // APIルート以外は認証チェックをスキップ
  if (!pathname.startsWith("/api/v1")) {
    return NextResponse.next();
  }

  // トークン検証
  const token = extractTokenFromHeader(request);
  if (!token) {
    return NextResponse.json(
      {
        status: "error",
        message: "認証に失敗しました",
      },
      { status: 401 }
    );
  }

  const payload = verifyToken(token);
  if (!payload) {
    return NextResponse.json(
      {
        status: "error",
        message: "認証に失敗しました",
      },
      { status: 401 }
    );
  }

  return NextResponse.next();
}

/**
 * Middlewareを適用するパスの設定
 */
export const config = {
  matcher: [
    /*
     * 以下を除くすべてのパスにマッチ:
     * - _next/static (静的ファイル)
     * - _next/image (画像最適化ファイル)
     * - favicon.ico (faviconファイル)
     * - public配下のファイル
     */
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)",
  ],
};
