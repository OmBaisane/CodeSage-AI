"use client";

import type { WorkspaceTab } from "./workspace-types";

interface WorkspaceNavigationProps {
  activeTab: WorkspaceTab;
  onTabChange: (tab: WorkspaceTab) => void;
}

const tabs: { id: WorkspaceTab; label: string }[] = [
  { id: "overview", label: "Overview" },
  { id: "editor", label: "Code Editor" },
  { id: "review", label: "AI Review" },
  { id: "history", label: "Review History" },
  { id: "assistant", label: "AI Assistant" },
  { id: "settings", label: "Project Settings" },
];

export function WorkspaceNavigation({
  activeTab,
  onTabChange,
}: WorkspaceNavigationProps) {
  return (
    <div className="mt-8 border-b border-border">
      <nav
        aria-label="Project workspace sections"
        className="-mb-px flex gap-1 overflow-x-auto"
      >
        {tabs.map(({ id, label }) => (
          <button
            key={id}
            type="button"
            onClick={() => onTabChange(id)}
            aria-current={activeTab === id ? "page" : undefined}
            className={`shrink-0 border-b-2 px-4 py-3 text-sm font-medium transition-colors ${
              activeTab === id
                ? "border-primary text-primary"
                : "border-transparent text-muted hover:text-foreground"
            }`}
          >
            {label}
          </button>
        ))}
      </nav>
    </div>
  );
}
