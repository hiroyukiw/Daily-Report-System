import jwt from "jsonwebtoken";
import { NextRequest } from "next/server";

import { prisma } from "@/lib/prisma";

/**
 * JWTペイロード型定義
 */
export interface JwtPayload {
  userId: number;
  email: string;
}

/**
 * 認証済みユーザー情報
 */
export interface AuthenticatedUser {
  id: number;
  name: string;
  email: string;
  isActive: boolean;
  managerId: number | null;
}

/**
 * JWT_SECRETの取得
 */
function getJwtSecret(): string {
  const secret = process.env.JWT_SECRET;
  if (!secret) {
    throw new Error("JWT_SECRET is not defined in environment variables");
  }
  return secret;
}

/**
 * JWTトークン生成
 */
export function generateToken(payload: JwtPayload): string {
  return jwt.sign(payload, getJwtSecret(), {
    expiresIn: "7d", // 7日間有効
  });
}

/**
 * JWTトークン検証
 */
export function verifyToken(token: string): JwtPayload | null {
  try {
    const decoded = jwt.verify(token, getJwtSecret()) as JwtPayload;
    return decoded;
  } catch {
    return null;
  }
}

/**
 * リクエストヘッダーからBearerトークンを抽出
 */
export function extractTokenFromHeader(request: NextRequest): string | null {
  const authHeader = request.headers.get("authorization");
  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    return null;
  }
  return authHeader.substring(7); // "Bearer "を除く
}

/**
 * リクエストから認証済みユーザー情報を取得
 * トークンが無効、もしくはユーザーが存在しない/無効な場合はnullを返す
 */
export async function getAuthenticatedUser(
  request: NextRequest
): Promise<AuthenticatedUser | null> {
  const token = extractTokenFromHeader(request);
  if (!token) {
    return null;
  }

  const payload = verifyToken(token);
  if (!payload) {
    return null;
  }

  // DBから最新のユーザー情報を取得
  const user = await prisma.salesPerson.findUnique({
    where: { id: payload.userId },
    select: {
      id: true,
      name: true,
      email: true,
      isActive: true,
      managerId: true,
    },
  });

  if (!user || !user.isActive) {
    return null;
  }

  return user;
}

/**
 * ユーザーが上長（マネージャー）かどうかを判定
 * managerId が null で、かつ部下（subordinates）が1件以上存在する場合に上長とみなす
 */
export async function isManager(userId: number): Promise<boolean> {
  const user = await prisma.salesPerson.findUnique({
    where: { id: userId },
    select: {
      managerId: true,
      _count: {
        select: {
          subordinates: true,
        },
      },
    },
  });

  if (!user) {
    return false;
  }

  return user.managerId === null && user._count.subordinates > 0;
}

/**
 * ユーザーが指定したユーザーの部下かどうかを確認
 */
export async function isSubordinateOf(
  userId: number,
  managerId: number
): Promise<boolean> {
  const user = await prisma.salesPerson.findFirst({
    where: {
      id: userId,
      managerId: managerId,
    },
  });

  return user !== null;
}
