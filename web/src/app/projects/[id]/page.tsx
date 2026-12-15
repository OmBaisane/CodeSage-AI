"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import dynamic from "next/dynamic";
import { useTheme } from "next-themes";

import { ApiError } from "@/lib/api";
import { detectLanguage } from "@/lib/language";
import {
  createProjectReview,
  deleteProject,
  deleteProjectFile,
  getProject,
  getProjectFile,
  listProjectFiles,
  pasteCode,
  updateProject,
  uploadFile,
  uploadZip,
  type Project,
  type ProjectFile,
  type ProjectFileContent,
} from "@/lib/projects";

import { useAuth } from "@/components/auth-provider";
import { useReviewPolling } from "@/hooks/use-review-polling";

import { AppShell } from "@/components/layout/app-shell";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";

import { ReviewPanel } from "@/components/reviews/review-panel";
import { ReviewHistory } from "@/components/reviews/review-history";

const MonacoEditor = dynamic(() => import("@monaco-editor/react"), {
  ssr: false,
  loading: () => (
    <div className="flex min-h-137.5 items-center justify-center bg-surface text-sm text-muted">
      Loading code editor...
    </div>
  ),
});

export default function ProjectWorkspacePage() {
  const params = useParams<{ id: string }>();
  const projectId = params.id;
  const router = useRouter();
  const { resolvedTheme } = useTheme();

  const { user, isLoading: isAuthLoading } = useAuth();
  const { reviewJob, startPolling } = useReviewPolling(projectId);

  const [project, setProject] = useState<Project | null>(null);
  const [files, setFiles] = useState<ProjectFile[]>([]);
  const [selectedFile, setSelectedFile] = useState<ProjectFileContent | null>(
    null,
  );
  const [openTabs, setOpenTabs] = useState<ProjectFileContent[]>([]);
  const [fileDrafts, setFileDrafts] = useState<Record<string, string>>({});

  const [content, setContent] = useState("");
  const [newPath, setNewPath] = useState("");
  const [newContent, setNewContent] = useState("");

  const [showPasteForm, setShowPasteForm] = useState(false);
  const [showEditProject, setShowEditProject] = useState(false);

  const [editName, setEditName] = useState("");
  const [editDescription, setEditDescription] = useState("");

  const [isEditingFile, setIsEditingFile] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [isUpdatingProject, setIsUpdatingProject] = useState(false);
  const [isDeletingProject, setIsDeletingProject] = useState(false);
  const [isStartingReview, setIsStartingReview] = useState(false);

  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  // ==========================================
  // LOAD WORKSPACE
  // ==========================================

  const loadWorkspace = useCallback(async () => {
    const [projectData, fileData] = await Promise.all([
      getProject(projectId),
      listProjectFiles(projectId),
    ]);

    setProject(projectData);
    setFiles(fileData);
  }, [projectId]);

  useEffect(() => {
    if (isAuthLoading) return;

    if (!user) {
      router.replace("/login");
      return;
    }

    let active = true;

    Promise.all([getProject(projectId), listProjectFiles(projectId)])
      .then(([projectData, fileData]) => {
        if (!active) return;

        setProject(projectData);
        setFiles(fileData);
      })
      .catch((err: unknown) => {
        if (!active) return;

        setError(
          err instanceof ApiError
            ? err.message
            : "Unable to load project workspace.",
        );
      })
      .finally(() => {
        if (active) {
          setIsLoading(false);
        }
      });

    return () => {
      active = false;
    };
  }, [user, isAuthLoading, projectId, router]);

  // ==========================================
  // AI CODE REVIEW
  // ==========================================

  async function handleStartReview() {
    if (files.length === 0) {
      setError("Add at least one source file before starting a review.");
      return;
    }

    setError("");
    setMessage("");
    setIsStartingReview(true);

    try {
      const result = await createProjectReview(projectId);

      startPolling(result.job.id);
      setMessage("AI review queued successfully.");
    } catch (err) {
      setError(
        err instanceof ApiError ? err.message : "Unable to start AI review.",
      );
    } finally {
      setIsStartingReview(false);
    }
  }

  // ==========================================
  // PROJECT MANAGEMENT
  // ==========================================

  function handleOpenEditProject() {
    if (!project) return;

    setEditName(project.name);
    setEditDescription(project.description ?? "");
    setShowEditProject((value) => !value);

    setError("");
    setMessage("");
  }

  async function handleUpdateProject(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    setError("");
    setMessage("");
    setIsUpdatingProject(true);

    try {
      const updated = await updateProject(projectId, {
        name: editName.trim(),
        description: editDescription.trim() || null,
      });

      setProject((current) => (current ? { ...current, ...updated } : updated));

      setShowEditProject(false);
      setMessage("Project updated successfully.");
    } catch (err) {
      setError(
        err instanceof ApiError ? err.message : "Unable to update project.",
      );
    } finally {
      setIsUpdatingProject(false);
    }
  }

  async function handleDeleteProject() {
    if (
      !window.confirm(
        `Delete project "${project?.name}" and all its files? This cannot be undone.`,
      )
    ) {
      return;
    }

    setError("");
    setIsDeletingProject(true);

    try {
      await deleteProject(projectId);
      router.push("/projects");
    } catch (err) {
      setError(
        err instanceof ApiError ? err.message : "Unable to delete project.",
      );
      setIsDeletingProject(false);
    }
  }

  // ==========================================
  // FILE OPERATIONS
  // ==========================================

  async function handleSelectFile(file: Pick<ProjectFile, "id" | "path">) {
    if (selectedFile?.id === file.id) return;

    setError("");
    setMessage("");

    if (selectedFile && isFileDirty) {
      setFileDrafts((current) => ({
        ...current,
        [selectedFile.id]: content,
      }));
    }

    try {
      const existingTab = openTabs.find((tab) => tab.id === file.id);
      const result = existingTab ?? (await getProjectFile(projectId, file.id));
      const draft = fileDrafts[file.id];
      const nextContent = draft ?? result.content;

      setOpenTabs((current) =>
        current.some((tab) => tab.id === result.id)
          ? current
          : [...current, result],
      );

      setSelectedFile(result);
      setContent(nextContent);
      setIsEditingFile(draft !== undefined && draft !== result.content);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Unable to open file.");
    }
  }

  async function handleSaveFile() {
    if (!selectedFile) return;

    setIsSaving(true);
    setError("");
    setMessage("");

    try {
      await pasteCode(projectId, {
        path: selectedFile.path,
        content,
      });

      await loadWorkspace();

      const updated = await getProjectFile(projectId, selectedFile.id);

      setSelectedFile(updated);
      setOpenTabs((current) =>
        current.map((tab) => (tab.id === updated.id ? updated : tab)),
      );
      setFileDrafts((current) => {
        const next = { ...current };
        delete next[updated.id];
        return next;
      });
      setContent(updated.content);
      setIsEditingFile(false);

      setMessage("File saved successfully.");
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Unable to save file.");
    } finally {
      setIsSaving(false);
    }
  }

  function handleCloseTab(file: ProjectFileContent) {
    const isActive = selectedFile?.id === file.id;
    const hasDraft = fileDrafts[file.id] !== undefined;
    const isDirty = isActive
      ? isFileDirty
      : hasDraft && fileDrafts[file.id] !== file.content;

    if (
      isDirty &&
      !window.confirm(`Discard unsaved changes in ${file.path}?`)
    ) {
      return;
    }

    const currentIndex = openTabs.findIndex((tab) => tab.id === file.id);
    const remainingTabs = openTabs.filter((tab) => tab.id !== file.id);

    setOpenTabs(remainingTabs);
    setFileDrafts((current) => {
      const next = { ...current };
      delete next[file.id];
      return next;
    });

    if (isActive) {
      const nextTab =
        remainingTabs[Math.min(currentIndex, remainingTabs.length - 1)];

      if (nextTab) {
        const draft = fileDrafts[nextTab.id];
        setSelectedFile(nextTab);
        setContent(draft ?? nextTab.content);
        setIsEditingFile(draft !== undefined && draft !== nextTab.content);
      } else {
        setSelectedFile(null);
        setContent("");
        setIsEditingFile(false);
      }
    }
  }
  async function handlePasteCode(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    setError("");
    setMessage("");

    try {
      await pasteCode(projectId, {
        path: newPath.trim(),
        content: newContent,
      });

      setNewPath("");
      setNewContent("");
      setShowPasteForm(false);

      await loadWorkspace();

      setMessage("Code added successfully.");
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Unable to add code.");
    }
  }

  async function handleUpload(file: File, isZip: boolean) {
    setError("");
    setMessage("");

    try {
      if (isZip) {
        await uploadZip(projectId, file);
      } else {
        await uploadFile(projectId, file);
      }

      await loadWorkspace();

      setMessage("Upload completed successfully.");
    } catch (err) {
      setError(
        err instanceof ApiError ? err.message : "Unable to upload file.",
      );
    }
  }

  async function handleDeleteFile(file: ProjectFile) {
    if (!window.confirm(`Delete ${file.path}?`)) return;

    setError("");
    setMessage("");

    try {
      await deleteProjectFile(projectId, file.id);

      const currentIndex = openTabs.findIndex((tab) => tab.id === file.id);
      const remainingTabs = openTabs.filter((tab) => tab.id !== file.id);

      setOpenTabs(remainingTabs);
      setFileDrafts((current) => {
        const next = { ...current };
        delete next[file.id];
        return next;
      });

      if (selectedFile?.id === file.id) {
        const nextTab =
          remainingTabs[Math.min(currentIndex, remainingTabs.length - 1)];

        setSelectedFile(nextTab ?? null);
        setContent(nextTab ? (fileDrafts[nextTab.id] ?? nextTab.content) : "");
        setIsEditingFile(
          nextTab
            ? fileDrafts[nextTab.id] !== undefined &&
                fileDrafts[nextTab.id] !== nextTab.content
            : false,
        );
      }

      await loadWorkspace();

      setMessage("File deleted successfully.");
    } catch (err) {
      setError(
        err instanceof ApiError ? err.message : "Unable to delete file.",
      );
    }
  }

  // ==========================================
  // LOADING STATE
  // ==========================================

  if (isAuthLoading || isLoading || !user) {
    return (
      <main className="flex min-h-screen items-center justify-center">
        <p className="text-sm text-muted">Loading project workspace...</p>
      </main>
    );
  }

  const historyRefreshKey =
    reviewJob && ["COMPLETED", "FAILED", "CANCELLED"].includes(reviewJob.status)
      ? `${reviewJob.id}:${reviewJob.status}`
      : "initial";

  const isProjectDirty =
    editName !== (project?.name ?? "") ||
    editDescription !== (project?.description ?? "");

  const detectedLanguage = selectedFile
    ? detectLanguage(selectedFile.path)
    : "plaintext";

  const editorLanguage =
    detectedLanguage !== "plaintext"
      ? detectedLanguage
      : selectedFile?.language || "plaintext";

  const isFileDirty = selectedFile !== null && content !== selectedFile.content;

  // ==========================================
  // PAGE
  // ==========================================

  return (
    <AppShell
      title={project?.name ?? "Project"}
      subtitle="Project workspace"
    >
        <section className="py-8">
          <Link
            href="/projects"
            className="text-sm text-muted hover:text-primary"
          >
            ← Back to projects
          </Link>

          {/* PROJECT HEADER */}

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
              <Button variant="outline" onClick={handleOpenEditProject}>
                {showEditProject ? "Close edit" : "Edit project"}
              </Button>

              <Button
                variant="danger"
                onClick={() => void handleDeleteProject()}
                disabled={isDeletingProject}
              >
                {isDeletingProject ? "Deleting..." : "Delete project"}
              </Button>

              <Button
                variant="outline"
                onClick={() => setShowPasteForm((value) => !value)}
              >
                {showPasteForm ? "Close" : "Paste code"}
              </Button>

              <label className="inline-flex min-h-10 cursor-pointer items-center rounded-lg bg-primary px-4 text-sm font-semibold text-white hover:bg-primary-hover">
                Upload file
                <input
                  type="file"
                  className="hidden"
                  onChange={(event) => {
                    const file = event.target.files?.[0];

                    if (file) {
                      void handleUpload(file, false);
                    }

                    event.currentTarget.value = "";
                  }}
                />
              </label>

              <label className="inline-flex min-h-10 cursor-pointer items-center rounded-lg border border-border px-4 text-sm font-semibold hover:bg-surface-muted">
                Upload ZIP
                <input
                  type="file"
                  accept=".zip,application/zip"
                  className="hidden"
                  onChange={(event) => {
                    const file = event.target.files?.[0];

                    if (file) {
                      void handleUpload(file, true);
                    }

                    event.currentTarget.value = "";
                  }}
                />
              </label>
            </div>
          </div>

          {/* EDIT PROJECT */}

          {showEditProject && (
            <Card className="mt-6" padding="lg">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2">
                    <Badge variant="primary">EDITING PROJECT</Badge>
                    {isProjectDirty && (
                      <Badge variant="warning">Unsaved changes</Badge>
                    )}
                  </div>

                  <h2 className="mt-2 text-lg font-semibold">
                    Edit project details
                  </h2>

                  <p className="mt-1 text-sm text-muted">
                    Update your project name and description.
                  </p>
                </div>
              </div>

              <form onSubmit={handleUpdateProject} className="mt-4 space-y-3">
                <input
                  value={editName}
                  onChange={(event) => setEditName(event.target.value)}
                  placeholder="Project name"
                  maxLength={120}
                  required
                  className="w-full rounded-lg border border-border bg-surface px-3 py-2 text-sm"
                />

                <textarea
                  value={editDescription}
                  onChange={(event) => setEditDescription(event.target.value)}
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
                    onClick={() => {
                      setEditName(project?.name ?? "");
                      setEditDescription(project?.description ?? "");
                      setShowEditProject(false);
                    }}
                  >
                    Cancel
                  </Button>

                  <Button
                    type="submit"
                    disabled={
                      isUpdatingProject || !isProjectDirty || !editName.trim()
                    }
                  >
                    {isUpdatingProject ? "Saving..." : "Save changes"}
                  </Button>
                </div>
              </form>
            </Card>
          )}

          {/* FEEDBACK */}

          {error && (
            <div
              role="alert"
              className="mt-5 rounded-lg border border-danger/30 bg-danger/10 p-3 text-sm text-danger"
            >
              {error}
            </div>
          )}

          {message && (
            <div
              role="status"
              className="mt-5 rounded-lg border border-success/30 bg-success/10 p-3 text-sm text-success"
            >
              {message}
            </div>
          )}

          {/* AI REVIEW */}

          <ReviewPanel
            fileCount={files.length}
            reviewJob={reviewJob}
            isStartingReview={isStartingReview}
            onStartReview={() => void handleStartReview()}
          />

          <ReviewHistory projectId={projectId} refreshKey={historyRefreshKey} />

          {/* PASTE CODE */}

          {showPasteForm && (
            <Card className="mt-6" padding="lg">
              <h2 className="font-semibold">Add code</h2>

              <form onSubmit={handlePasteCode} className="mt-4 space-y-3">
                <input
                  value={newPath}
                  onChange={(event) => setNewPath(event.target.value)}
                  placeholder="src/index.ts"
                  maxLength={500}
                  required
                  className="w-full rounded-lg border border-border bg-surface px-3 py-2 text-sm"
                />

                <textarea
                  value={newContent}
                  onChange={(event) => setNewContent(event.target.value)}
                  placeholder="Paste your code here..."
                  rows={8}
                  maxLength={1_000_000}
                  required
                  className="w-full rounded-lg border border-border bg-surface px-3 py-2 font-mono text-sm"
                />

                <Button type="submit">Add file</Button>
              </form>
            </Card>
          )}

          {/* PROJECT FILES AND EDITOR */}

          <div className="mt-8 grid min-w-0 grid-cols-1 gap-5 lg:grid-cols-[300px_minmax(0,1fr)]">
            {/* FILE LIST */}

            <Card padding="none" className="min-w-0 max-w-full">
              <div className="border-b border-border px-4 py-4">
                <h2 className="font-semibold">Project files</h2>

                <p className="mt-1 text-xs text-muted">{files.length} files</p>
              </div>

              {files.length === 0 ? (
                <p className="p-5 text-sm text-muted">
                  No files yet. Upload a file, ZIP or paste code.
                </p>
              ) : (
                <div className="max-h-162.5 overflow-y-auto p-2">
                  {files.map((file) => (
                    <div
                      key={file.id}
                      className={`mb-1 flex min-w-0 items-center gap-2 rounded-lg px-2 py-2 ${
                        selectedFile?.id === file.id
                          ? "bg-primary/10"
                          : "hover:bg-surface-muted"
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => void handleSelectFile(file)}
                        className="min-w-0 flex-1 truncate text-left text-sm"
                      >
                        {file.path}
                      </button>

                      <button
                        type="button"
                        onClick={() => void handleDeleteFile(file)}
                        title="Delete file"
                        className="shrink-0 rounded px-2 py-1 text-xs text-danger hover:bg-danger/10"
                      >
                        Delete
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </Card>

            {/* CODE EDITOR */}

            <Card padding="none" className="min-w-0 max-w-full overflow-hidden">
              {selectedFile ? (
                <>
                  {openTabs.length > 0 && (
                    <div className="flex min-w-0 overflow-x-auto border-b border-border bg-surface-muted/50">
                      {openTabs.map((tab) => {
                        const active = selectedFile?.id === tab.id;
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
                                void handleSelectFile({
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
                              onClick={() => handleCloseTab(tab)}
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
                        <span className="text-xs text-muted">
                          {editorLanguage}
                        </span>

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
                            onClick={() => {
                              setContent(selectedFile.content);
                              setFileDrafts((current) => {
                                const next = { ...current };
                                delete next[selectedFile.id];
                                return next;
                              });
                              setIsEditingFile(false);
                              setError("");
                              setMessage("");
                            }}
                            disabled={isSaving || !isFileDirty}
                          >
                            Cancel
                          </Button>

                          <Button
                            size="sm"
                            onClick={() => void handleSaveFile()}
                            disabled={isSaving || !isFileDirty}
                          >
                            {isSaving ? "Saving..." : "Save changes"}
                          </Button>
                        </>
                      ) : (
                        <Button
                          size="sm"
                          onClick={() => {
                            setIsEditingFile(true);
                            setMessage("");
                            setError("");
                          }}
                        >
                          Edit
                        </Button>
                      )}
                    </div>
                  </div>

                  <MonacoEditor
                    height="550px"
                    language={editorLanguage}
                    theme={
                      resolvedTheme === "light"
                        ? "codesage-light"
                        : "codesage-dark"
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
                      if (isEditingFile && selectedFile) {
                        const nextContent = value ?? "";
                        setContent(nextContent);
                        setFileDrafts((current) => ({
                          ...current,
                          [selectedFile.id]: nextContent,
                        }));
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
                    <div className="font-mono text-3xl text-primary">
                      {"</>"}
                    </div>

                    <h2 className="mt-4 font-semibold">Code editor</h2>

                    <p className="mt-2 text-sm text-muted">
                      Select a file to view and edit its source code.
                    </p>
                  </div>
                </div>
              )}
            </Card>
          </div>
        </section>
          </AppShell>
  );
}
