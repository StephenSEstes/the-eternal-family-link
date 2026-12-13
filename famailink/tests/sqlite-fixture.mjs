import { DatabaseSync } from "node:sqlite";

// Exercise query predicates and transactions against real rows. Oracle-specific locking
// and deployment compatibility still require the documented deployed-environment checks.
export function fixtureDb() {
  const db = new DatabaseSync(":memory:");
  db.function("NVL", (value, fallback) => value ?? fallback);
  return {
    db,
    connection: {
      execute: async (sql, binds = {}) => {
        if (sql.startsWith("LOCK TABLE")) return {};
        const portable = sql.replace(/ FOR UPDATE/g, "").replace(/FETCH FIRST 1 ROWS ONLY/g, "LIMIT 1");
        const statement = db.prepare(portable);
        const params = Object.fromEntries(Object.entries(binds).map(([key, value]) => [`:${key}`, value]));
        if (/^\s*SELECT/i.test(sql)) {
          return { rows: statement.all(params).map((row) => Object.fromEntries(Object.entries(row).map(([key, value]) => [key.toUpperCase(), value]))) };
        }
        return { rowsAffected: statement.run(params).changes };
      },
      commit: async () => db.exec("COMMIT"),
      rollback: async () => db.exec("ROLLBACK"),
    },
  };
}
