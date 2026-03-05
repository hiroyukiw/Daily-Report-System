import { NextResponse } from "next/server";

/**
 * 成功レスポンス
 */
export function successResponse<T>(
  data: T,
  status: number = 200
): NextResponse {
  return NextResponse.json(
    {
      status: "success",
      data,
    },
    { status }
  );
}

/**
 * 成功メッセージレスポンス（dataなし）
 */
export function successMessageResponse(
  message: string,
  status: number = 200
): NextResponse {
  return NextResponse.json(
    {
      status: "success",
      message,
    },
    { status }
  );
}

/**
 * エラーレスポンス
 */
export function errorResponse(
  message: string,
  status: number = 400,
  errors?: Array<{ field: string; message: string }>
): NextResponse {
  return NextResponse.json(
    {
      status: "error",
      message,
      ...(errors && { errors }),
    },
    { status }
  );
}

/**
 * バリデーションエラーレスポンス
 */
export function validationErrorResponse(
  errors: Array<{ field: string; message: string }>
): NextResponse {
  return errorResponse("バリデーションエラー", 422, errors);
}

/**
 * 認証エラーレスポンス
 */
export function unauthorizedResponse(
  message: string = "認証に失敗しました"
): NextResponse {
  return errorResponse(message, 401);
}

/**
 * 権限エラーレスポンス
 */
export function forbiddenResponse(
  message: string = "この操作を実行する権限がありません"
): NextResponse {
  return errorResponse(message, 403);
}

/**
 * リソース未存在エラーレスポンス
 */
export function notFoundResponse(
  message: string = "リソースが見つかりません"
): NextResponse {
  return errorResponse(message, 404);
}

/**
 * サーバーエラーレスポンス
 */
export function internalServerErrorResponse(
  message: string = "サーバーエラーが発生しました"
): NextResponse {
  return errorResponse(message, 500);
}
