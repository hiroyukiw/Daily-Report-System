import { NextRequest } from "next/server";
import { z } from "zod";

import {
  successResponse,
  unauthorizedResponse,
  validationErrorResponse,
  internalServerErrorResponse,
} from "@/lib/api-response";
import { generateToken } from "@/lib/auth";
import { verifyPassword } from "@/lib/password";
import { prisma } from "@/lib/prisma";

/**
 * ログインリクエストのバリデーションスキーマ
 */
const loginSchema = z.object({
  email: z
    .string({ message: "メールアドレスは必須です" })
    .email({ message: "メールアドレスの形式が不正です" }),
  password: z
    .string({ message: "パスワードは必須です" })
    .min(1, { message: "パスワードは必須です" }),
});

/**
 * POST /api/v1/auth/login
 * ログイン認証を行い、JWTトークンを返却する
 */
export async function POST(request: NextRequest) {
  try {
    // リクエストボディの取得
    const body = await request.json();

    // バリデーション
    const validationResult = loginSchema.safeParse(body);
    if (!validationResult.success) {
      const errors = validationResult.error.issues.map((err) => ({
        field: err.path.join("."),
        message: err.message,
      }));
      return validationErrorResponse(errors);
    }

    const { email, password } = validationResult.data;

    // ユーザー検索
    const user = await prisma.salesPerson.findUnique({
      where: { email },
      select: {
        id: true,
        name: true,
        email: true,
        password: true,
        isActive: true,
        managerId: true,
        _count: {
          select: {
            subordinates: true,
          },
        },
      },
    });

    // ユーザーが存在しない、またはパスワードが不一致
    if (!user || !(await verifyPassword(password, user.password))) {
      return unauthorizedResponse(
        "メールアドレスまたはパスワードが正しくありません"
      );
    }

    // 無効化されたユーザー
    if (!user.isActive) {
      return unauthorizedResponse(
        "メールアドレスまたはパスワードが正しくありません"
      );
    }

    // JWTトークン生成
    const token = generateToken({
      userId: user.id,
      email: user.email,
    });

    // is_managerの判定: managerId が null かつ subordinates が1件以上
    const isUserManager =
      user.managerId === null && user._count.subordinates > 0;

    // レスポンス
    return successResponse({
      token,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        is_manager: isUserManager,
      },
    });
  } catch (error) {
    // エラーハンドリング
    if (error instanceof SyntaxError) {
      return validationErrorResponse([
        { field: "body", message: "リクエストボディの形式が不正です" },
      ]);
    }

    return internalServerErrorResponse();
  }
}
