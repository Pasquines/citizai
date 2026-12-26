// @vitest-environment node
import { readFileSync } from "node:fs";
import { describe, expect, it, vi } from "vitest";
vi.mock("./db", () => ({ db: {} }));
import { ACCOUNT_TABLES, accountRow, exportAccount } from "./account";

const read = (path: string) => readFileSync(new URL(path, import.meta.url), "utf8");

describe("account export and deletion", () => {
  it("covers every table that stores a reader's data", () => {
    const schema = read("../shared/schema.ts");
    const fromSchema = [...schema.matchAll(/pgTable\("([a-z_]+)",\s*\{([\s\S]*?)\n\}/g)]
      .filter(([, name, body]) => name !== "users" && /"(user_id|created_by)"/.test(body))
      .map(([, name]) => name);
    const fromStartup = ["./routes.ts", "./push.ts"].flatMap(file => [...read(file).matchAll(/CREATE TABLE IF NOT EXISTS ([a-z_]+) \([^)]*user_id/g)].map(([, name]) => name));
    const listed = ACCOUNT_TABLES.map(t => t.table);
    for (const table of [...fromSchema, ...fromStartup]) expect(listed).toContain(table);
  });

  it("never exports a password hash", () => {
    expect(accountRow({ id: "u1", email: "a@b.c", password: "hash" })).toEqual({ id: "u1", email: "a@b.c" });
    expect(accountRow(undefined)).toBeNull();
  });

  it("exports the account and each table under a readable name", async () => {
    let call = 0;
    const query = vi.fn(async () => (call++ === 0 ? [{ id: "u1", password: "x", location: "Ponce, Puerto Rico" }] : [{ id: `row${call}` }]));
    const data = await exportAccount("u1", query);
    expect(data.account).toEqual({ id: "u1", location: "Ponce, Puerto Rico" });
    for (const { key } of ACCOUNT_TABLES) expect(Array.isArray(data[key])).toBe(true);
    expect(query).toHaveBeenCalledTimes(ACCOUNT_TABLES.length + 1);
  });
});
