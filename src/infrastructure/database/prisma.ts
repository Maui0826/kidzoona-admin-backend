import { PrismaMariaDb } from "@prisma/adapter-mariadb";
import { PrismaClient } from "../../generated/prisma/client.js";
import { config } from "../../config/env.js";

let prisma: PrismaClient | undefined;

export function getPrismaClient(): PrismaClient {
  if (!config.databaseUrl) throw new Error("Database is not configured");
  if (!prisma) {
    const url = new URL(config.databaseUrl);
    if (url.protocol !== "mysql:")
      throw new Error("DATABASE_URL must use the mysql scheme");
    const adapter = new PrismaMariaDb({
      host: url.hostname,
      port: Number(url.port || 3306),
      user: decodeURIComponent(url.username),
      password: decodeURIComponent(url.password),
      database: decodeURIComponent(url.pathname.slice(1)),
      connectionLimit: 5,
      connectTimeout: 5_000,
      acquireTimeout: 5_000,
    });
    prisma = new PrismaClient({ adapter });
  }
  return prisma;
}

export async function disconnectDatabase(): Promise<void> {
  if (prisma) {
    await prisma.$disconnect();
    prisma = undefined;
  }
}
