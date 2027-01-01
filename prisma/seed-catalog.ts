import { PrismaClient } from "@prisma/client";
import { bulkImportCatalog } from "../src/lib/catalogUtils";
import { INDIA_CATALOG_SEED } from "./catalog-data";
import { EXPANDED_CORE_CATALOG } from "./catalog-data-expanded-core";
import { EXPANDED_MORE_CATALOG } from "./catalog-data-expanded-more";

const prisma = new PrismaClient();

async function main() {
  console.log("Seeding Nivaar Marketplace Indian electronics catalog...");
  const base = await bulkImportCatalog(prisma, INDIA_CATALOG_SEED);
  console.log("Base seed complete:", base);
  const core = await bulkImportCatalog(prisma, EXPANDED_CORE_CATALOG);
  console.log("Expanded core seed complete:", core);
  const more = await bulkImportCatalog(prisma, EXPANDED_MORE_CATALOG);
  console.log("Expanded tech & appliances seed complete:", more);
}

main()
  .catch((err) => {
    console.error("Catalog seed failed:", err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
