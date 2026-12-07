import { PrismaClient } from "@prisma/client";

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined;
  sqliteConfigured?: boolean;
};

export const prisma =
  globalForPrisma.prisma ??
  new PrismaClient({
    log: process.env.NODE_ENV === "development" ? ["error", "warn"] : ["error"],
  });

if (!globalForPrisma.sqliteConfigured) {
  globalForPrisma.sqliteConfigured = true;
  const dbUrl = process.env.DATABASE_URL ?? "";
  if (dbUrl.startsWith("file:")) {
    // Enable WAL & busy_timeout to minimize SQLITE_BUSY under concurrent DUDI saves
    prisma
      .$queryRawUnsafe("PRAGMA journal_mode = WAL;")
      .then(() => prisma.$queryRawUnsafe("PRAGMA busy_timeout = 5000;"))
      .catch(() => {
        // Ignore if database file is not yet initialized during build
      });
  }
}

if (process.env.NODE_ENV !== "production") {
  globalForPrisma.prisma = prisma;
}
