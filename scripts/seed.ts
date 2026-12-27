import { embedModelName } from "../lib/ai";
import { closeDb } from "../lib/db";
import { seed } from "../lib/seed";

async function main() {
  const count = await seed();
  const where = process.env.DATABASE_URL ? "the DATABASE_URL database" : "the local database";
  console.log(`Stored ${count} chunks in ${where} using "${embedModelName()}" embeddings.`);
  await closeDb();
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
