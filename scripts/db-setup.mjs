// Creates Recap Twin's tables and functions. Run: npm run db:setup
import fs from "node:fs";
import path from "node:path";
import pg from "pg";

const url = process.env.DATABASE_URL;
if (!url || url.includes("YOUR-DATABASE-PASSWORD")) {
  console.error("Set DATABASE_URL in .env.local first (replace YOUR-DATABASE-PASSWORD).");
  process.exit(1);
}

const dir = path.join(process.cwd(), "supabase", "migrations");
const files = fs.readdirSync(dir).filter((f) => f.endsWith(".sql")).sort();

const client = new pg.Client({ connectionString: url, ssl: { rejectUnauthorized: false } });
try {
  await client.connect();
} catch (e) {
  console.error("Could not connect:", e.message);
  console.error(
    "\nIf this is a network/ENOTFOUND/timeout error, your network may not support IPv6." +
      "\nIn Supabase: Connect → Session pooler → copy that URI into DATABASE_URL and run again.",
  );
  process.exit(1);
}

for (const f of files) {
  process.stdout.write(`Applying ${f} ... `);
  await client.query(fs.readFileSync(path.join(dir, f), "utf8"));
  console.log("done");
}
const { rows } = await client.query("select public.rt_site_stats() as s");
console.log("Check OK:", JSON.stringify(rows[0].s));
await client.end();
