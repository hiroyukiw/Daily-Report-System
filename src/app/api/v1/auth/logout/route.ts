import { NextRequest } from "next/server";

import {
  successMessageResponse,
  unauthorizedResponse,
} from "@/lib/api-response";
import { extractTokenFromHeader, verifyToken } from "@/lib/auth";

/**
 * POST /api/v1/auth/logout
 * ログアウト処理を行う
 *
 * Note: JWT認証の場合、サーバー側でのセッション管理がないため、
 * ログアウト処理は主にクライアント側でトークンを破棄することで実現される。
 * このAPIは認証チェックとログアウト成功メッセージの返却を行う。
 */
export async function POST(request: NextRequest) {
  // トークン検証
  const token = extractTokenFromHeader(request);
  if (!token) {
    return unauthorizedResponse("認証に失敗しました");
  }

  const payload = verifyToken(token);
  if (!payload) {
    return unauthorizedResponse("認証に失敗しました");
  }

  // ログアウト成功
  return successMessageResponse("ログアウトしました");
}
