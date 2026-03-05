import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

/**
 * パスワードハッシュ化ヘルパー
 */
async function hashPassword(password: string): Promise<string> {
  return await bcrypt.hash(password, 10);
}

/**
 * データベースシード
 */
async function main() {
  // パスワードをハッシュ化
  const hashedPassword = await hashPassword("password123");

  // ============================================
  // 営業担当者マスタのシードデータ
  // ============================================

  // 1. 上長（佐藤部長）- managerId=null, 部下が存在するため is_manager=true
  const manager = await prisma.salesPerson.upsert({
    where: { email: "sato@example.com" },
    update: {},
    create: {
      name: "佐藤部長",
      email: "sato@example.com",
      password: hashedPassword,
      isActive: true,
      managerId: null,
    },
  });

  // 2. 営業担当者（山田太郎）- 佐藤部長の部下
  const yamada = await prisma.salesPerson.upsert({
    where: { email: "yamada@example.com" },
    update: {},
    create: {
      name: "山田太郎",
      email: "yamada@example.com",
      password: hashedPassword,
      isActive: true,
      managerId: manager.id,
    },
  });

  // 3. 営業担当者（鈴木花子）- 佐藤部長の部下
  const suzuki = await prisma.salesPerson.upsert({
    where: { email: "suzuki@example.com" },
    update: {},
    create: {
      name: "鈴木花子",
      email: "suzuki@example.com",
      password: hashedPassword,
      isActive: true,
      managerId: manager.id,
    },
  });

  // 4. 無効化されたユーザー（テスト用）
  await prisma.salesPerson.upsert({
    where: { email: "inactive@example.com" },
    update: {},
    create: {
      name: "無効ユーザー",
      email: "inactive@example.com",
      password: hashedPassword,
      isActive: false,
      managerId: manager.id,
    },
  });

  // ============================================
  // 顧客マスタのシードデータ
  // ============================================

  const abcCompany = await prisma.customer.upsert({
    where: { id: 1 },
    update: {},
    create: {
      id: 1,
      name: "ABC商事",
      address: "東京都千代田区丸の内1-1-1",
      phone: "03-1234-5678",
      isActive: true,
    },
  });

  const defIndustry = await prisma.customer.upsert({
    where: { id: 2 },
    update: {},
    create: {
      id: 2,
      name: "DEF工業",
      address: "大阪府大阪市北区梅田2-2-2",
      phone: "06-2345-6789",
      isActive: true,
    },
  });

  const ghiTrading = await prisma.customer.upsert({
    where: { id: 3 },
    update: {},
    create: {
      id: 3,
      name: "GHI物産",
      address: "名古屋市中区栄3-1-1",
      phone: "052-123-4567",
      isActive: true,
    },
  });

  // 無効な顧客（テスト用）
  await prisma.customer.upsert({
    where: { id: 4 },
    update: {},
    create: {
      id: 4,
      name: "無効顧客",
      address: "福岡市博多区博多駅前1-1-1",
      phone: "092-987-6543",
      isActive: false,
    },
  });

  // ============================================
  // 日報サンプルデータ
  // ============================================

  // 山田太郎の日報（2026-03-04）
  const report1 = await prisma.dailyReport.upsert({
    where: {
      salesPersonId_reportDate: {
        salesPersonId: yamada.id,
        reportDate: new Date("2026-03-04"),
      },
    },
    update: {},
    create: {
      reportDate: new Date("2026-03-04"),
      problem: "競合他社の値下げへの対応方針について相談したい。",
      plan: "ABC商事へ見積もり再提出、GHI物産へ初回訪問。",
      salesPersonId: yamada.id,
    },
  });

  // 訪問記録
  await prisma.visitRecord.upsert({
    where: { id: 1 },
    update: {},
    create: {
      id: 1,
      content:
        "新規提案の打合せ。先方の課題をヒアリングし、次回見積もり提出予定。",
      visitedAt: new Date("2026-03-04T09:00:00+09:00"),
      dailyReportId: report1.id,
      customerId: abcCompany.id,
    },
  });

  await prisma.visitRecord.upsert({
    where: { id: 2 },
    update: {},
    create: {
      id: 2,
      content: "見積もり提出。概ね好感触、来週回答予定。",
      visitedAt: new Date("2026-03-04T11:00:00+09:00"),
      dailyReportId: report1.id,
      customerId: defIndustry.id,
    },
  });

  // 上長のコメント
  await prisma.reportComment.upsert({
    where: { id: 1 },
    update: {},
    create: {
      id: 1,
      body: "競合の件、明日の会議で対応策を検討しましょう。",
      dailyReportId: report1.id,
      commenterId: manager.id,
    },
  });

  await prisma.reportComment.upsert({
    where: { id: 2 },
    update: {},
    create: {
      id: 2,
      body: "GHI物産の訪問、資料を事前に共有してください。",
      dailyReportId: report1.id,
      commenterId: manager.id,
    },
  });

  // 鈴木花子の日報（2026-03-03）
  const report2 = await prisma.dailyReport.upsert({
    where: {
      salesPersonId_reportDate: {
        salesPersonId: suzuki.id,
        reportDate: new Date("2026-03-03"),
      },
    },
    update: {},
    create: {
      reportDate: new Date("2026-03-03"),
      problem: null,
      plan: "既存顧客のフォローアップを実施。",
      salesPersonId: suzuki.id,
    },
  });

  await prisma.visitRecord.upsert({
    where: { id: 3 },
    update: {},
    create: {
      id: 3,
      content: "定期訪問。特に問題なし。",
      visitedAt: new Date("2026-03-03T14:00:00+09:00"),
      dailyReportId: report2.id,
      customerId: defIndustry.id,
    },
  });

  await prisma.visitRecord.upsert({
    where: { id: 4 },
    update: {},
    create: {
      id: 4,
      content: "新製品の紹介。興味を持っていただけた。",
      visitedAt: new Date("2026-03-03T16:00:00+09:00"),
      dailyReportId: report2.id,
      customerId: ghiTrading.id,
    },
  });
}

main()
  .then(async () => {
    await prisma.$disconnect();
  })
  .catch(async (e) => {
    console.error(e);
    await prisma.$disconnect();
    process.exit(1);
  });
