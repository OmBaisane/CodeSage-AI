"use client";

import type { ComponentProps } from "react";
import { WorkspacePasteForm } from "./workspace-paste-form";
import { WorkspaceFileExplorer } from "./workspace-file-explorer";
import { WorkspaceEditor } from "./workspace-editor";

type PasteProps = ComponentProps<typeof WorkspacePasteForm>;
type ExplorerProps = ComponentProps<typeof WorkspaceFileExplorer>;
type EditorProps = ComponentProps<typeof WorkspaceEditor>;

interface Props {
  active: boolean;
  pasteProps: PasteProps;
  explorerProps: ExplorerProps;
  editorProps: EditorProps;
}

export function WorkspaceEditorSection({
  active,
  pasteProps,
  explorerProps,
  editorProps,
}: Props) {
  return (
    <div className={active ? "mt-6 min-w-0" : "hidden"}>
      <WorkspacePasteForm {...pasteProps} />

      <div className="mt-5 grid min-w-0 grid-cols-1 gap-5 lg:grid-cols-[280px_minmax(0,1fr)]">
        <WorkspaceFileExplorer {...explorerProps} />
        <WorkspaceEditor {...editorProps} />
      </div>
    </div>
  );
}
