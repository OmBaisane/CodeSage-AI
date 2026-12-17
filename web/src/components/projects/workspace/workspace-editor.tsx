"use client";

import dynamic from "next/dynamic";
import { useTheme } from "next-themes";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import type { ProjectFileContent } from "@/lib/projects";

const MonacoEditor = dynamic(() => import("@monaco-editor/react"), {
  ssr: false,
  loading: () => (
    <div className="flex min-h-137.5 items-center justify-center bg-surface text-sm text-muted">
      Loading code editor...
    </div>
  ),
});

interface WorkspaceEditorProps {
  selectedFile: ProjectFileContent | null;
  openTabs: ProjectFileContent[];
  fileDrafts: Record<string, string>;
  content: string;
  editorLanguage: string;
  isEditingFile: boolean;
  isFileDirty: boolean;
  isSaving: boolean;
  onSelectFile: (file: Pick<ProjectFileContent, "id" | "path">) => void;
  onCloseTab: (file: ProjectFileContent) => void;
  onContentChange: (value: string) => void;
  onCancel: () => void;
  onEdit: () => void;
  onSave: () => void;
}

export function WorkspaceEditor({
  selectedFile,
  openTabs,
  fileDrafts,
  content,
  editorLanguage,
  isEditingFile,
  isFileDirty,
  isSaving,
  onSelectFile,
  onCloseTab,
  onContentChange,
  onCancel,
  onEdit,
  onSave,
}: WorkspaceEditorProps) {
  const { resolvedTheme } = useTheme();
  return (
    <Card padding="none" className="min-w-0 max-w-full overflow-hidden">
      {selectedFile ? (
        <>
          {openTabs.length > 0 && (
            <div className="flex min-w-0 overflow-x-auto border-b border-border bg-surface-muted/50">
              {openTabs.map((tab) => {
                const active = selectedFile.id === tab.id;
                const dirty = active
                  ? isFileDirty
                  : fileDrafts[tab.id] !== undefined &&
                    fileDrafts[tab.id] !== tab.content;

                return (
                  <div
                    key={tab.id}
                    className={`group flex shrink-0 items-center gap-2 border-r border-border px-3 py-2 text-xs ${
                      active
                        ? "border-b-2 border-b-primary bg-surface font-semibold text-foreground"
                        : "text-muted hover:bg-surface hover:text-foreground"
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() =>
                        onSelectFile({
                          id: tab.id,
                          path: tab.path,
                        })
                      }
                      className="flex max-w-48 items-center gap-2 truncate"
                      title={tab.path}
                    >
                      <span className="truncate">
                        {tab.path.split("/").pop()}
                      </span>

                      {dirty && (
                        <span
                          className="h-2 w-2 shrink-0 rounded-full bg-primary"
                          title="Unsaved changes"
                        />
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={() => onCloseTab(tab)}
                      className="rounded px-1 text-muted hover:bg-surface-muted hover:text-foreground"
                      title={`Close ${tab.path}`}
                      aria-label={`Close ${tab.path}`}
                    >
                      ×
                    </button>
                  </div>
                );
              })}
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border px-4 py-3">
            <div className="min-w-0">
              <h2 className="truncate text-sm font-semibold">
                {selectedFile.path}
              </h2>

              <div className="mt-1 flex flex-wrap items-center gap-2">
                <span className="text-xs text-muted">{editorLanguage}</span>

                <Badge variant={isEditingFile ? "primary" : "default"}>
                  {isEditingFile ? "EDITING FILE" : "READ ONLY"}
                </Badge>

                {isEditingFile && isFileDirty && (
                  <Badge variant="warning">Unsaved changes</Badge>
                )}
              </div>
            </div>

            <div className="flex shrink-0 gap-2">
              {isEditingFile ? (
                <>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={onCancel}
                    disabled={isSaving || !isFileDirty}
                  >
                    Cancel
                  </Button>

                  <Button
                    size="sm"
                    onClick={onSave}
                    disabled={isSaving || !isFileDirty}
                  >
                    {isSaving ? "Saving..." : "Save changes"}
                  </Button>
                </>
              ) : (
                <Button size="sm" onClick={onEdit}>
                  Edit
                </Button>
              )}
            </div>
          </div>

          <MonacoEditor
            height="550px"
            language={editorLanguage}
            theme={
              resolvedTheme === "light" ? "codesage-light" : "codesage-dark"
            }
            beforeMount={(monaco) => {
              monaco.editor.defineTheme("codesage-dark", {
                base: "vs-dark",
                inherit: true,
                rules: [
                  {
                    token: "comment",
                    foreground: "9298AE",
                    fontStyle: "italic",
                  },
                  { token: "keyword", foreground: "B4A5FF" },
                  { token: "string", foreground: "75D6A5" },
                  { token: "number", foreground: "F0B879" },
                  { token: "function", foreground: "79B8FF" },
                  { token: "type", foreground: "67D5E8" },
                ],
                colors: {
                  "editor.background": "#090A10",
                  "editor.foreground": "#F1F1F7",
                  "editorLineNumber.foreground": "#555B72",
                  "editorLineNumber.activeForeground": "#9288FF",
                  "editor.lineHighlightBackground": "#151824",
                  "editor.selectionBackground": "#38316B",
                  "editor.inactiveSelectionBackground": "#27233F",
                  "editorCursor.foreground": "#9288FF",
                  "editorIndentGuide.background": "#272B3B",
                  "editorIndentGuide.activeBackground": "#635BDB",
                  "editorWidget.background": "#151824",
                  "editorWidget.border": "#272B3B",
                  "editorGutter.background": "#090A10",
                  "minimap.background": "#090A10",
                  "scrollbarSlider.background": "#383E5355",
                  "scrollbarSlider.hoverBackground": "#635BDB66",
                  "scrollbarSlider.activeBackground": "#9288FF88",
                },
              });

              monaco.editor.defineTheme("codesage-light", {
                base: "vs",
                inherit: true,
                rules: [
                  {
                    token: "comment",
                    foreground: "85899A",
                    fontStyle: "italic",
                  },
                  { token: "keyword", foreground: "635BDB" },
                  { token: "string", foreground: "16845B" },
                  { token: "number", foreground: "B56A16" },
                  { token: "function", foreground: "2867C7" },
                  { token: "type", foreground: "087F91" },
                ],
                colors: {
                  "editor.background": "#F7F8FC",
                  "editor.foreground": "#171827",
                  "editorLineNumber.foreground": "#A0A4B5",
                  "editorLineNumber.activeForeground": "#635BDB",
                  "editor.lineHighlightBackground": "#EEEDFF",
                  "editor.selectionBackground": "#DCD9FF",
                  "editor.inactiveSelectionBackground": "#E8E7F5",
                  "editorCursor.foreground": "#635BDB",
                  "editorIndentGuide.background": "#E5E7F0",
                  "editorIndentGuide.activeBackground": "#635BDB",
                  "editorWidget.background": "#FFFFFF",
                  "editorWidget.border": "#E5E7F0",
                  "editorGutter.background": "#F7F8FC",
                  "minimap.background": "#F7F8FC",
                  "scrollbarSlider.background": "#A0A4B555",
                  "scrollbarSlider.hoverBackground": "#635BDB55",
                  "scrollbarSlider.activeBackground": "#635BDB88",
                },
              });
            }}
            value={isEditingFile ? content : selectedFile.content}
            onChange={(value) => {
              if (isEditingFile) {
                onContentChange(value ?? "");
              }
            }}
            options={{
              readOnly: !isEditingFile,
              minimap: { enabled: true },
              lineNumbers: "on",
              fontSize: 14,
              lineHeight: 22,
              tabSize: 2,
              wordWrap: "on",
              scrollBeyondLastLine: false,
              automaticLayout: true,
              padding: { top: 16, bottom: 16 },
              renderLineHighlight: "all",
              scrollbar: {
                verticalScrollbarSize: 10,
                horizontalScrollbarSize: 10,
              },
            }}
          />
        </>
      ) : (
        <div className="flex min-h-137.5 items-center justify-center p-8 text-center">
          <div>
            <div className="font-mono text-3xl text-primary">{"</>"}</div>

            <h2 className="mt-4 font-semibold">Code editor</h2>

            <p className="mt-2 text-sm text-muted">
              Select a file to view and edit its source code.
            </p>
          </div>
        </div>
      )}
    </Card>
  );
}
