import { rm } from "node:fs/promises";
import pg from "pg";

const TEST_DATABASE_URL = "postgresql://goodjob:goodjob@127.0.0.1:5433/goodjob_test";

export default async function globalSetup() {
  const client = new pg.Client({ connectionString: TEST_DATABASE_URL });
  await client.connect();
  try {
    const { rows } = await client.query<{ tablename: string }>(
      `SELECT tablename FROM pg_tables WHERE schemaname = 'public' AND tablename <> '_prisma_migrations'`,
    );
    if (rows.length) {
      const names = rows.map((r) => `"${r.tablename}"`).join(", ");
      await client.query(`TRUNCATE ${names} RESTART IDENTITY CASCADE`);
    }
  } finally {
    await client.end();
  }
  await rm("private_uploads_test", { recursive: true, force: true });
}
