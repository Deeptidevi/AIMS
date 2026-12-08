// READ-ONLY. Produces (1) a full logical JSON backup of every non-empty table and
// (2) a deletion-impact report for the E2E development test records.
// Every query runs inside a READ ONLY transaction; nothing is written to the database.
//
// Usage (from backend/):  node scripts/legacy-migration/cleanup-impact.mjs <outDir>
import fs from "node:fs";
import path from "node:path";
import "dotenv/config";
import { PrismaClient } from "@prisma/client";

const outDir = path.resolve(process.argv[2] ?? "../migration-output/cleanup-impact");
fs.mkdirSync(outDir, { recursive: true });
const prisma = new PrismaClient();
const json = (v) => JSON.stringify(v, (_k, x) => (typeof x === "bigint" ? Number(x) : x), 2);
const E2E_COMPANY_PATTERN = "E2E FinCorp E2E\\_%";

async function main() {
  const result = await prisma.$transaction(
    async (tx) => {
      await tx.$executeRawUnsafe("SET TRANSACTION READ ONLY");

      // ---------- 1. Full logical backup ----------
      const tables = await tx.$queryRawUnsafe(
        `SELECT table_name FROM information_schema.tables
          WHERE table_schema='public' AND table_type='BASE TABLE' ORDER BY table_name`,
      );
      const backup = {};
      for (const { table_name } of tables) {
        const rows = await tx.$queryRawUnsafe(`SELECT * FROM "public"."${table_name}"`);
        if (rows.length) backup[table_name] = rows;
      }

      // ---------- 2. FK graph from the catalog ----------
      const fks = await tx.$queryRawUnsafe(`
        SELECT c.conname, src.relname AS src_table, a.attname AS src_col,
               tgt.relname AS tgt_table, ta.attname AS tgt_col, c.confdeltype AS on_delete
          FROM pg_constraint c
          JOIN pg_class src ON src.oid=c.conrelid JOIN pg_class tgt ON tgt.oid=c.confrelid
          JOIN pg_namespace n ON n.oid=src.relnamespace
          JOIN pg_attribute a  ON a.attrelid=c.conrelid  AND a.attnum=c.conkey[1]
          JOIN pg_attribute ta ON ta.attrelid=c.confrelid AND ta.attnum=c.confkey[1]
         WHERE c.contype='f' AND n.nspname='public'`);
      const onDeleteLabel = { a: "NO ACTION", r: "RESTRICT", c: "CASCADE", n: "SET NULL", d: "SET DEFAULT" };

      // ---------- 3. Seed set: E2E companies -> records ----------
      const companies = await tx.$queryRawUnsafe(`SELECT id, name FROM companies WHERE name LIKE $1`, E2E_COMPANY_PATTERN);
      const affected = new Map(); // table -> Set(id)
      const add = (t, ids) => { if (!affected.has(t)) affected.set(t, new Set()); ids.forEach((i) => affected.get(t).add(i)); };
      add("companies", companies.map((c) => c.id));

      // Walk FKs to a fixed point: any row referencing an affected row is affected
      const edges = []; // for the report
      let changed = true;
      while (changed) {
        changed = false;
        for (const fk of fks) {
          const tgtIds = affected.get(fk.tgt_table);
          if (!tgtIds || tgtIds.size === 0) continue;
          const rows = await tx.$queryRawUnsafe(
            `SELECT id FROM "public"."${fk.src_table}" WHERE "${fk.src_col}" = ANY($1::text[])`, [...tgtIds]);
          const before = affected.get(fk.src_table)?.size ?? 0;
          add(fk.src_table, rows.map((r) => r.id));
          if ((affected.get(fk.src_table)?.size ?? 0) !== before) changed = true;
          if (rows.length) edges.push({ from: `${fk.src_table}.${fk.src_col}`, to: `${fk.tgt_table}.${fk.tgt_col}`, onDelete: onDeleteLabel[fk.on_delete], rows: rows.length });
        }
      }
      // Rows whose ids are pointed at by affected rows but are NOT owned by the E2E set (must be kept)
      const referencedOutside = [];
      for (const fk of fks) {
        const srcIds = affected.get(fk.src_table);
        if (!srcIds?.size || affected.get(fk.tgt_table)) continue;
        const rows = await tx.$queryRawUnsafe(
          `SELECT DISTINCT "${fk.src_col}" AS ref FROM "public"."${fk.src_table}" WHERE id = ANY($1::text[]) AND "${fk.src_col}" IS NOT NULL`, [...srcIds]);
        if (rows.length) referencedOutside.push({ via: `${fk.src_table}.${fk.src_col}`, keepTable: fk.tgt_table, distinctRefs: rows.length });
      }
      const allIds = [...affected.values()].flatMap((s) => [...s]);
      const auditRefs = await tx.$queryRawUnsafe(
        `SELECT entity_type, action, count(*)::int n FROM audit_logs WHERE entity_id = ANY($1::text[]) GROUP BY 1,2 ORDER BY 1,2`, allIds);
      const records = await tx.$queryRawUnsafe(
        `SELECT mr.id, mr.record_code, mr.current_stage, mr.data_source, mr.deleted_at IS NOT NULL AS soft_deleted, mr.import_batch_id, c.name AS company
           FROM master_records mr JOIN companies c ON c.id=mr.company_id WHERE c.name LIKE $1`, E2E_COMPANY_PATTERN);
      const e2eRows = {};
      for (const [t, ids] of affected) e2eRows[t] = backup[t]?.filter((r) => ids.has(r.id)) ?? [];

      return { backup, companies, records, affected: Object.fromEntries([...affected].map(([t, s]) => [t, s.size])), edges, referencedOutside, auditRefs, e2eRows };
    },
    { timeout: 180000 },
  );

  const stamp = new Date().toISOString().replace(/[:.]/g, "-");
  fs.writeFileSync(path.join(outDir, `full-backup-${stamp}.json`), json(result.backup));
  fs.writeFileSync(path.join(outDir, `e2e-records-backup-${stamp}.json`), json(result.e2eRows));
  const report = {
    generatedAt: new Date().toISOString(),
    backupTables: Object.fromEntries(Object.entries(result.backup).map(([t, r]) => [t, r.length])),
    e2eCompanies: result.companies.map((c) => c.name),
    e2eRecords: result.records,
    rowsThatWouldBeDeleted: result.affected,
    foreignKeyPaths: result.edges,
    keptRowsReferencedByDeletedRows: result.referencedOutside,
    auditLogReferences_PRESERVED: result.auditRefs,
  };
  fs.writeFileSync(path.join(outDir, `deletion-impact-${stamp}.json`), json(report));
  console.log(json(report));
  console.log("\nFiles written to", outDir);
}

main()
  .catch((e) => { console.error("ERR", String(e.message).replace(/postgres(ql)?:\/\/\S+/g, "***")); process.exitCode = 1; })
  .finally(() => prisma.$disconnect());
