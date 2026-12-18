"use client";

import type { WorkspaceTab } from "./workspace-types";

interface WorkspaceOverviewProps {
  fileCount: number;
  openTabCount: number;
  unsavedCount: number;
  latestReview: string;
  onNavigate: (tab: WorkspaceTab) => void;
}

export function WorkspaceOverview({
  fileCount,
  openTabCount,
  unsavedCount,
  latestReview,
  onNavigate,
}: WorkspaceOverviewProps) {
  return (
    <div className="mt-6">
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="rounded-xl border border-border bg-surface p-5">
          <p className="text-sm text-muted">Project files</p>
          <p className="mt-2 text-3xl font-bold">{fileCount}</p>
        </div>

        <div className="rounded-xl border border-border bg-surface p-5">
          <p className="text-sm text-muted">Open editor tabs</p>
          <p className="mt-2 text-3xl font-bold">{openTabCount}</p>
        </div>

        <div className="rounded-xl border border-border bg-surface p-5">
          <p className="text-sm text-muted">Unsaved changes</p>
          <p className="mt-2 text-3xl font-bold">{unsavedCount}</p>
        </div>

        <div className="rounded-xl border border-border bg-surface p-5">
          <p className="text-sm text-muted">Latest review</p>
          <p className="mt-2 text-lg font-semibold">{latestReview}</p>
        </div>
      </div>

      <div className="mt-6 rounded-xl border border-border bg-surface p-6">
        <h2 className="text-lg font-semibold">Welcome to your workspace</h2>
        <p className="mt-2 text-sm leading-6 text-muted">
          Manage source files, review code with AI, explore previous reviews,
          and discuss your project with the AI assistant.
        </p>

        <div className="mt-5 flex flex-wrap gap-3">
          <button
            type="button"
            onClick={() => onNavigate("editor")}
            className="rounded-lg bg-primary px-4 py-2.5 text-sm font-semibold text-white hover:bg-primary-hover"
          >
            Open Code Editor
          </button>

          <button
            type="button"
            onClick={() => onNavigate("review")}
            className="rounded-lg border border-border px-4 py-2.5 text-sm font-semibold hover:bg-surface-muted"
          >
            Start AI Review
          </button>

          <button
            type="button"
            onClick={() => onNavigate("assistant")}
            className="rounded-lg border border-border px-4 py-2.5 text-sm font-semibold hover:bg-surface-muted"
          >
            Open AI Assistant
          </button>
        </div>
      </div>
    </div>
  );
}
