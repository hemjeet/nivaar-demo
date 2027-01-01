import { PrismaClient } from "@prisma/client";
import { bulkImportCatalog } from "../src/lib/catalogUtils";
import { INDIA_CATALOG_SEED } from "./catalog-data";

const prisma = new PrismaClient();

async function main() {
  console.log("Seeding Nivaar Marketplace Indian electronics catalog...");
  const summary = await bulkImportCatalog(prisma, INDIA_CATALOG_SEED);
  console.log("Catalog seed complete:", summary);
}

main()
  .catch((err) => {
    console.error("Catalog seed failed:", err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
