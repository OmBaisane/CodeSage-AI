import {
  File as FileIcon,
  FileCode2,
  FileImage,
  FileJson2,
  FileText,
  type LucideIcon,
} from "lucide-react";

export function getWorkspaceFileIcon(path: string): LucideIcon {
  const extension = path.split(".").pop()?.toLowerCase() ?? "";

  if (
    [
      "ts",
      "tsx",
      "js",
      "jsx",
      "py",
      "java",
      "go",
      "rs",
      "css",
      "html",
    ].includes(extension)
  ) {
    return FileCode2;
  }

  if (["json", "jsonc"].includes(extension)) return FileJson2;

  if (["png", "jpg", "jpeg", "gif", "svg", "webp"].includes(extension)) {
    return FileImage;
  }

  if (["md", "txt", "yaml", "yml", "xml", "toml"].includes(extension)) {
    return FileText;
  }

  return FileIcon;
}

export function formatWorkspaceFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;

  if (bytes < 1024 * 1024) {
    return `${(bytes / 1024).toFixed(1)} KB`;
  }

  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}
