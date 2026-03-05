import bcrypt from "bcryptjs";

/**
 * パスワードのハッシュ化（saltラウンド: 10）
 */
export async function hashPassword(password: string): Promise<string> {
  return await bcrypt.hash(password, 10);
}

/**
 * パスワードの検証
 * @param password 平文パスワード
 * @param hashedPassword ハッシュ化されたパスワード
 * @returns 一致すればtrue、不一致ならfalse
 */
export async function verifyPassword(
  password: string,
  hashedPassword: string
): Promise<boolean> {
  return await bcrypt.compare(password, hashedPassword);
}
