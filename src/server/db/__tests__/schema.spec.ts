import { auditLog } from "../schema.js";
import { getTableColumns } from "drizzle-orm";

describe("audit_log schema", () => {
  it("exposes the expected columns", () => {
    const cols = Object.keys(getTableColumns(auditLog));
    expect(cols).toEqual(expect.arrayContaining(["id", "createdAt", "actor", "action", "payload"]));
  });
});
