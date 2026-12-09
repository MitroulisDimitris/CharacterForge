// Removes the browser tests' characters ("QA …") from the test account, straight from the database (2026-12-04: the
// scripts' clicks on Delete sometimes missed, e.g. when the run ended on a character page, and 14 were left behind).
// Also removes the sessions they host ("QA …"). Every qa-*.mjs script calls it at the end; it also runs on its own:
//   node scripts/qa-cleanup.mjs
import fs from "fs";
import { pathToFileURL } from "url";
import { createClient } from "@supabase/supabase-js";

export async function cleanupQA() {
  const env = Object.fromEntries(fs.readFileSync(".env.local", "utf8").split(/\r?\n/).filter((l) => l.includes("=") && !l.startsWith("#")).map((l) => [l.slice(0, l.indexOf("=")).trim(), l.slice(l.indexOf("=") + 1).trim()]));
  const db = createClient(env.VITE_SUPABASE_URL, env.VITE_SUPABASE_ANON_KEY, { auth: { persistSession: false } });
  const { error: loginError } = await db.auth.signInWithPassword({ email: env.CF_TEST_EMAIL, password: env.CF_TEST_PASSWORD });
  if (loginError) throw loginError;
  // Only the test account's own rows are visible (RLS), and only the "QA " ones are removed.
  const { data, error } = await db.from("characters").delete().like("data->>name", "QA %").select("id, data->>name");
  // and the sessions the scripts host ("QA …"; only the test account's own can be deleted)
  const { data: sessions, error: sError } = await db.from("sessions").delete().like("name", "QA %").select("id, name");
  await db.auth.signOut({ scope: "local" });
  if (error) throw error;
  if (sError) throw sError;
  return [...data.map((r) => r.name), ...sessions.map((s) => `session ${s.name}`)];
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const gone = await cleanupQA();
  console.log(gone.length ? `removed ${gone.length}: ${gone.join(", ")}` : "no test characters left");
}
