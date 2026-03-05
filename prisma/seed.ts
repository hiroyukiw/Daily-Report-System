import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  // 管理者（上長）を作成
  const manager = await prisma.salesPerson.upsert({
    where: { email: "sato@example.com" },
    update: {},
    create: {
      name: "佐藤部長",
      email: "sato@example.com",
      password: "password123",
      isActive: true,
    },
  });

  // 営業担当者を作成
  const yamada = await prisma.salesPerson.upsert({
    where: { email: "yamada@example.com" },
    update: {},
    create: {
      name: "山田太郎",
      email: "yamada@example.com",
      password: "password123",
      isActive: true,
      managerId: manager.id,
    },
  });

  const suzuki = await prisma.salesPerson.upsert({
    where: { email: "suzuki@example.com" },
    update: {},
    create: {
      name: "鈴木花子",
      email: "suzuki@example.com",
      password: "password123",
      isActive: true,
      managerId: manager.id,
    },
  });

  // 顧客を作成
  const customerAbc = await prisma.customer.upsert({
    where: { id: 1 },
    update: {},
    create: {
      name: "ABC商事",
      address: "東京都千代田区丸の内1-1-1",
      phone: "03-1234-5678",
      isActive: true,
    },
  });

  const customerDef = await prisma.customer.upsert({
    where: { id: 2 },
    update: {},
    create: {
      name: "DEF工業",
      address: "大阪府大阪市中央区本町2-2-2",
      phone: "06-2345-6789",
      isActive: true,
    },
  });

  const customerGhi = await prisma.customer.upsert({
    where: { id: 3 },
    update: {},
    create: {
      name: "GHI物産",
      address: "名古屋市中区栄3-3-3",
      phone: "052-345-6789",
      isActive: true,
    },
  });

  // 無効化された顧客（テスト用）
  const customerInactive = await prisma.customer.upsert({
    where: { id: 4 },
    update: {},
    create: {
      name: "旧JKL商店",
      address: "福岡市博多区博多駅前4-4-4",
      phone: "092-456-7890",
      isActive: false,
    },
  });

  console.log("Seed data created:");
  console.log({ manager, yamada, suzuki });
  console.log({
    customerAbc,
    customerDef,
    customerGhi,
    customerInactive,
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
