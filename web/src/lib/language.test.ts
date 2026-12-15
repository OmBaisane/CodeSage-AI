import { describe, expect, it } from "vitest";
import { detectLanguage } from "./language";

describe("detectLanguage", () => {
  it.each([
    ["App.tsx", "typescript"],
    ["index.ts", "typescript"],
    ["App.jsx", "javascript"],
    ["index.js", "javascript"],
    ["styles.css", "css"],
    ["styles.scss", "scss"],
    ["index.html", "html"],
    ["config.json", "json"],
    ["script.py", "python"],
    ["Main.java", "java"],
    ["query.sql", "sql"],
    ["README.md", "markdown"],
    ["Dockerfile", "dockerfile"],
    ["Makefile", "makefile"],
  ])("detects %s as %s", (filePath, expected) => {
    expect(detectLanguage(filePath)).toBe(expected);
  });

  it("supports Windows file paths", () => {
    expect(detectLanguage("src\\components\\App.tsx")).toBe("typescript");
  });

  it("supports nested Unix file paths", () => {
    expect(detectLanguage("src/components/styles.css")).toBe("css");
  });

  it("handles uppercase extensions", () => {
    expect(detectLanguage("App.TSX")).toBe("typescript");
  });

  it("returns plaintext for unknown extensions", () => {
    expect(detectLanguage("file.unknown")).toBe("plaintext");
  });

  it("returns plaintext when no extension exists", () => {
    expect(detectLanguage("LICENSE")).toBe("plaintext");
  });
});
