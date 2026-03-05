import { PrismaClient } from "@prisma/client";

/**
 * PrismaClientシングルトン
 * 開発環境ではホットリロード時にインスタンスが増殖しないようglobalに保持
 */
const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined;
};

export const prisma =
  globalForPrisma.prisma ??
  new PrismaClient({
    log:
      process.env.NODE_ENV === "development"
        ? ["query", "error", "warn"]
        : ["error"],
  });

if (process.env.NODE_ENV !== "production") {
  globalForPrisma.prisma = prisma;
}
