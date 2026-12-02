import { describe, expect, it } from "vitest";

import { safeNextPath } from "./authPaths";

describe("safeNextPath", () => {
  it("站內路徑原樣通過（含 query）", () => {
    expect(safeNextPath("/explore")).toBe("/explore");
    expect(safeNextPath("/spots/green-island?activity=surf")).toBe("/spots/green-island?activity=surf");
    expect(safeNextPath("/")).toBe("/");
  });

  it("空值回首頁", () => {
    expect(safeNextPath(null)).toBe("/");
    expect(safeNextPath(undefined)).toBe("/");
    expect(safeNextPath("")).toBe("/");
  });

  it("外部網址回首頁", () => {
    expect(safeNextPath("https://evil.com")).toBe("/");
    expect(safeNextPath("http://evil.com/x")).toBe("/");
    expect(safeNextPath("javascript:alert(1)")).toBe("/");
    expect(safeNextPath("evil.com")).toBe("/");
  });

  it("// 與 /\\ 開頭回首頁", () => {
    expect(safeNextPath("//evil.com")).toBe("/");
    expect(safeNextPath("//evil.com/path")).toBe("/");
    expect(safeNextPath("/\\evil.com")).toBe("/");
  });

  it("夾帶控制字元回首頁", () => {
    expect(safeNextPath("/\t/evil.com")).toBe("/");
    expect(safeNextPath("/\n/evil.com")).toBe("/");
  });
});
