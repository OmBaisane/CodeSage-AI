"use client";

import type { ComponentProps } from "react";
import { WorkspaceProjectForm } from "./workspace-project-form";

type FormProps = ComponentProps<typeof WorkspaceProjectForm>;

interface Props {
  active: boolean;
  showEditProject: boolean;
  formProps: FormProps;
  onEdit: () => void;
  isDeletingProject: boolean;
  onDelete: () => void;
}

export function WorkspaceSettingsSection({
  active,
  showEditProject,
  formProps,
  onEdit,
  isDeletingProject,
  onDelete,
}: Props) {
  return (
    <div className={active ? "mt-6" : "hidden"}>
      <div className="max-w-3xl rounded-xl border border-border bg-surface p-5 sm:p-6">
        <h2 className="text-lg font-semibold">Project details</h2>
        <p className="mt-1 text-sm text-muted">
          Update your project name and description.
        </p>

        <div className="mt-5">
          <WorkspaceProjectForm {...formProps} />

          {!showEditProject && (
            <button
              type="button"
              onClick={onEdit}
              className="rounded-lg bg-primary px-4 py-2.5 text-sm font-semibold text-white hover:bg-primary-hover"
            >
              Edit project details
            </button>
          )}
        </div>

        <div className="mt-8 border-t border-border pt-6">
          <h3 className="font-semibold text-red-500">Danger zone</h3>
          <p className="mt-2 text-sm text-muted">
            Permanently delete this project and its files.
          </p>
          <button
            type="button"
            onClick={onDelete}
            disabled={isDeletingProject}
            className="mt-4 rounded-lg border border-red-500/40 px-4 py-2.5 text-sm font-semibold text-red-500 transition-colors hover:bg-red-500/10 disabled:opacity-50"
          >
            {isDeletingProject ? "Deleting..." : "Delete project"}
          </button>
        </div>
      </div>
    </div>
  );
}
