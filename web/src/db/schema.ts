import {
  pgTable,
  uuid,
  text,
  timestamp,
  integer,
  boolean,
  doublePrecision,
  index,
} from "drizzle-orm/pg-core";

export const users = pgTable("users", {
  id: uuid("id").defaultRandom().primaryKey(),
  email: text("email").notNull().unique(),
  passwordHash: text("password_hash").notNull(),
  apiToken: text("api_token").notNull().unique(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const scans = pgTable(
  "scans",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    target: text("target").notNull(),
    toolVersion: text("tool_version"),
    generatedAt: timestamp("generated_at"),
    totalAssets: integer("total_assets").notNull().default(0),
    quantumVulnerable: integer("quantum_vulnerable").notNull().default(0),
    complianceScore: doublePrecision("compliance_score").notNull().default(0),
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (t) => [index("scans_user_idx").on(t.userId)],
);

export const assets = pgTable(
  "assets",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    scanId: uuid("scan_id")
      .notNull()
      .references(() => scans.id, { onDelete: "cascade" }),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    assetKey: text("asset_key").notNull(),
    name: text("name").notNull(),
    assetType: text("asset_type").notNull(),
    primitive: text("primitive").notNull(),
    algorithm: text("algorithm"),
    keySize: integer("key_size"),
    curve: text("curve"),
    quantumVulnerable: boolean("quantum_vulnerable").notNull(),
    quantumThreat: text("quantum_threat").notNull(),
    severity: text("severity").notNull(),
    dataLifetime: text("data_lifetime").notNull(),
    recommendation: text("recommendation"),
    source: text("source").notNull(),
    location: text("location").notNull(),
    line: integer("line"),
    snippet: text("snippet"),
  },
  (t) => [
    index("assets_user_idx").on(t.userId),
    index("assets_scan_idx").on(t.scanId),
    index("assets_severity_idx").on(t.severity),
  ],
);

export type AssetRow = typeof assets.$inferSelect;
export type ScanRow = typeof scans.$inferSelect;
export type UserRow = typeof users.$inferSelect;
