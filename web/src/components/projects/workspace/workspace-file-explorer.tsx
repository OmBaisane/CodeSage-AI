"use client";

import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import {
  getWorkspaceFileIcon,
  formatWorkspaceFileSize,
} from "@/lib/workspace/workspace-utils";
import type { ProjectFile, ProjectFileContent } from "@/lib/projects";
import { Search } from "lucide-react";

interface WorkspaceFileExplorerProps {
  files: ProjectFile[];
  filteredFiles: ProjectFile[];
  fileSearch: string;
  selectedFile: ProjectFileContent | null;
  onSearchChange: (value: string) => void;
  onSelectFile: (file: Pick<ProjectFile, "id" | "path">) => void;
  onDeleteFile: (file: ProjectFile) => void;
}

export function WorkspaceFileExplorer({
  files,
  filteredFiles,
  fileSearch,
  selectedFile,
  onSearchChange,
  onSelectFile,
  onDeleteFile,
}: WorkspaceFileExplorerProps) {
  return (
    <Card padding="none" className="min-w-0 max-w-full">
      <div className="space-y-3 border-b border-border px-4 py-4">
        <div className="flex items-center justify-between gap-2">
          <h2 className="font-semibold">File explorer</h2>
          <Badge>{files.length} files</Badge>
        </div>

        <div className="relative">
          <Search
            size={16}
            className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted"
          />

          <input
            type="search"
            value={fileSearch}
            onChange={(event) => onSearchChange(event.target.value)}
            placeholder="Search files..."
            aria-label="Search project files"
            className="h-10 w-full rounded-lg border border-border bg-surface-elevated pl-9 pr-3 text-sm outline-none transition-colors focus:border-primary"
          />
        </div>

        <p className="text-xs text-muted">
          Showing {filteredFiles.length} of {files.length} files
        </p>
      </div>

      <div className="max-h-162.5 overflow-y-auto p-2">
        {filteredFiles.length === 0 ? (
          <div className="px-4 py-10 text-center">
            <Search size={22} className="mx-auto text-muted" />

            <p className="mt-3 text-sm font-medium">
              {fileSearch.trim() ? "No matching files" : "No files yet"}
            </p>

            <p className="mt-1 text-xs text-muted">
              {fileSearch.trim()
                ? "Try another filename or extension."
                : "Upload a file, ZIP or paste code."}
            </p>
          </div>
        ) : (
          filteredFiles.map((file) => {
            const FileIcon = getWorkspaceFileIcon(file.path);

            return (
              <div
                key={file.id}
                className={`mb-1 flex min-w-0 items-center gap-2 rounded-lg px-2 py-2 transition-colors ${
                  selectedFile?.id === file.id
                    ? "bg-primary/10"
                    : "hover:bg-surface-muted"
                }`}
              >
                <button
                  type="button"
                  onClick={() => onSelectFile(file)}
                  className="flex min-w-0 flex-1 items-center gap-2 text-left"
                  title={file.path}
                >
                  <FileIcon size={16} className="shrink-0 text-primary" />

                  <span className="min-w-0 flex-1 truncate text-sm">
                    {file.path}
                  </span>

                  <span className="hidden shrink-0 text-[10px] text-muted xl:block">
                    {formatWorkspaceFileSize(file.sizeBytes)}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => onDeleteFile(file)}
                  title="Delete file"
                  aria-label={`Delete ${file.path}`}
                  className="shrink-0 rounded px-2 py-1 text-xs text-danger hover:bg-danger/10"
                >
                  Delete
                </button>
              </div>
            );
          })
        )}
      </div>
    </Card>
  );
}
