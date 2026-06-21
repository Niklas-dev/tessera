import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import * as schema from "./schema";

const url =
  process.env.DATABASE_URL ?? "postgres://tessera:tessera@localhost:5433/tessera";

const globalForDb = globalThis as unknown as {
  _tesseraClient?: ReturnType<typeof postgres>;
};

const client = globalForDb._tesseraClient ?? postgres(url, { max: 5 });
if (process.env.NODE_ENV !== "production") {
  globalForDb._tesseraClient = client;
}

export const db = drizzle(client, { schema });
export { schema };
