"use client";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import type { Project } from "@/lib/projects";

interface WorkspaceHeaderProps {
  project: Project | null;
  showEditProject: boolean;
  showPasteForm: boolean;
  isDeletingProject: boolean;
  isUploading: boolean;
  uploadType: "file" | "zip" | null;
  uploadStatus: string;
  onToggleEdit: () => void;
  onDeleteProject: () => void;
  onTogglePaste: () => void;
  onUpload: (file: File, isZip: boolean) => void;
}

export function WorkspaceHeader({
  project,
  showEditProject,
  showPasteForm,
  isDeletingProject,
  isUploading,
  uploadType,
  uploadStatus,
  onToggleEdit,
  onDeleteProject,
  onTogglePaste,
  onUpload,
}: WorkspaceHeaderProps) {
  return (
    <div className="mt-5 flex flex-wrap items-start justify-between gap-4">
      <div className="min-w-0">
        <Badge variant="primary">Project workspace</Badge>

        <h1 className="mt-3 wrap-break-words text-3xl font-bold">
          {project?.name ?? "Project"}
        </h1>

        <p className="mt-2 text-sm text-muted">
          {project?.description || "Manage and edit your source files."}
        </p>
      </div>

      <div className="flex flex-wrap gap-2">
        <Button variant="outline" onClick={onToggleEdit}>
          {showEditProject ? "Close edit" : "Edit project"}
        </Button>

        <Button
          variant="danger"
          onClick={onDeleteProject}
          disabled={isDeletingProject}
        >
          {isDeletingProject ? "Deleting..." : "Delete project"}
        </Button>

        <Button variant="outline" onClick={onTogglePaste}>
          {showPasteForm ? "Close" : "Paste code"}
        </Button>

        <label className="inline-flex min-h-10 cursor-pointer items-center rounded-lg bg-primary px-4 text-sm font-semibold text-white hover:bg-primary-hover">
          {uploadType === "file" ? (
            <span className="size-4 animate-spin rounded-full border-2 border-white/40 border-t-white" />
          ) : null}
          {uploadType === "file" ? "Uploading..." : "Upload file"}
          <input
            type="file"
            disabled={isUploading}
            className="hidden"
            onChange={(event) => {
              const file = event.target.files?.[0];
              if (file) onUpload(file, false);
              event.currentTarget.value = "";
            }}
          />
        </label>

        <label className="inline-flex min-h-10 cursor-pointer items-center rounded-lg border border-border px-4 text-sm font-semibold hover:bg-surface-muted">
          {uploadType === "zip" ? (
            <span className="size-4 animate-spin rounded-full border-2 border-current/30 border-t-current" />
          ) : null}
          {uploadType === "zip" ? "Processing..." : "Upload ZIP"}
          <input
            type="file"
            accept=".zip,application/zip"
            disabled={isUploading}
            className="hidden"
            onChange={(event) => {
              const file = event.target.files?.[0];
              if (file) onUpload(file, true);
              event.currentTarget.value = "";
            }}
          />
        </label>
        {isUploading && (
          <p role="status" className="basis-full text-xs text-muted">
            {uploadStatus}
          </p>
        )}
      </div>
    </div>
  );
}



