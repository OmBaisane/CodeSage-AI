const LANGUAGE_MAP: Record<string, string> = {
  tsx: "typescript",
  ts: "typescript",
  jsx: "javascript",
  js: "javascript",
  mjs: "javascript",
  cjs: "javascript",
  css: "css",
  scss: "scss",
  less: "less",
  html: "html",
  htm: "html",
  json: "json",
  jsonc: "json",
  py: "python",
  java: "java",
  c: "c",
  h: "c",
  cpp: "cpp",
  cc: "cpp",
  hpp: "cpp",
  cs: "csharp",
  go: "go",
  rs: "rust",
  php: "php",
  rb: "ruby",
  sql: "sql",
  md: "markdown",
  mdx: "mdx",
  xml: "xml",
  yaml: "yaml",
  yml: "yaml",
  sh: "shell",
  bash: "shell",
  ps1: "powershell",
  dockerfile: "dockerfile",
  graphql: "graphql",
  gql: "graphql",
  vue: "vue",
  svelte: "svelte",
};

export function detectLanguage(filePath: string): string {
  const fileName = filePath.split(/[\\/]/).pop()?.toLowerCase() ?? "";

  if (fileName === "dockerfile") return "dockerfile";
  if (fileName === "makefile") return "makefile";

  const extension = fileName.includes(".")
    ? (fileName.split(".").pop() ?? "")
    : "";

  return LANGUAGE_MAP[extension] ?? "plaintext";
}
