"use client";

import type { FormEvent } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";

interface WorkspaceProjectFormProps {
  show: boolean;
  isProjectDirty: boolean;
  isUpdatingProject: boolean;
  editName: string;
  editDescription: string;
  onNameChange: (value: string) => void;
  onDescriptionChange: (value: string) => void;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
  onCancel: () => void;
}

export function WorkspaceProjectForm({
  show,
  isProjectDirty,
  isUpdatingProject,
  editName,
  editDescription,
  onNameChange,
  onDescriptionChange,
  onSubmit,
  onCancel,
}: WorkspaceProjectFormProps) {
  if (!show) return null;

  return (
    <Card className="mt-6" padding="lg">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <Badge variant="primary">EDITING PROJECT</Badge>
            {isProjectDirty && <Badge variant="warning">Unsaved changes</Badge>}
          </div>

          <h2 className="mt-2 text-lg font-semibold">Edit project details</h2>

          <p className="mt-1 text-sm text-muted">
            Update your project name and description.
          </p>
        </div>
      </div>

      <form onSubmit={onSubmit} className="mt-4 space-y-3">
        <input
          value={editName}
          onChange={(event) => onNameChange(event.target.value)}
          placeholder="Project name"
          maxLength={120}
          required
          className="w-full rounded-lg border border-border bg-surface px-3 py-2 text-sm"
        />

        <textarea
          value={editDescription}
          onChange={(event) => onDescriptionChange(event.target.value)}
          placeholder="Project description (optional)"
          rows={3}
          maxLength={500}
          className="w-full rounded-lg border border-border bg-surface px-3 py-2 text-sm"
        />

        <div className="flex flex-wrap gap-2">
          <Button
            type="button"
            variant="outline"
            disabled={isUpdatingProject}
            onClick={onCancel}
          >
            Cancel
          </Button>

          <Button
            type="submit"
            disabled={isUpdatingProject || !isProjectDirty || !editName.trim()}
          >
            {isUpdatingProject ? "Saving..." : "Save changes"}
          </Button>
        </div>
      </form>
    </Card>
  );
}
