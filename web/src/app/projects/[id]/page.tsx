"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { ApiError } from "@/lib/api";
import {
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
import { Container } from "@/components/layout/container";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { ThemeToggle } from "@/components/theme-toggle";

export default function ProjectWorkspacePage() {
  const params = useParams<{ id: string }>();
  const projectId = params.id;
  const router = useRouter();
  const { user, isLoading: isAuthLoading } = useAuth();

  const [project, setProject] = useState<Project | null>(null);
  const [files, setFiles] = useState<ProjectFile[]>([]);
  const [selectedFile, setSelectedFile] = useState<ProjectFileContent | null>(
    null,
  );
  const [content, setContent] = useState("");
  const [newPath, setNewPath] = useState("");
  const [newContent, setNewContent] = useState("");
  const [showPasteForm, setShowPasteForm] = useState(false);
  const [showEditProject, setShowEditProject] = useState(false);
  const [editName, setEditName] = useState("");
  const [editDescription, setEditDescription] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [isUpdatingProject, setIsUpdatingProject] = useState(false);
  const [isDeletingProject, setIsDeletingProject] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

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
        if (active) {
          setProject(projectData);
          setFiles(fileData);
        }
      })
      .catch((err: unknown) => {
        if (active) {
          setError(
            err instanceof ApiError
              ? err.message
              : "Unable to load project workspace.",
          );
        }
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });

    return () => {
      active = false;
    };
  }, [user, isAuthLoading, projectId, router]);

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
      router.push("/dashboard");
    } catch (err) {
      setError(
        err instanceof ApiError ? err.message : "Unable to delete project.",
      );
      setIsDeletingProject(false);
    }
  }

  async function handleSelectFile(file: ProjectFile) {
    setError("");
    setMessage("");

    try {
      const result = await getProjectFile(projectId, file.id);
      setSelectedFile(result);
      setContent(result.content);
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
      setContent(updated.content);
      setMessage("File saved successfully.");
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Unable to save file.");
    } finally {
      setIsSaving(false);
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
      setSelectedFile(null);
      setContent("");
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

      if (selectedFile?.id === file.id) {
        setSelectedFile(null);
        setContent("");
      }

      await loadWorkspace();
      setMessage("File deleted successfully.");
    } catch (err) {
      setError(
        err instanceof ApiError ? err.message : "Unable to delete file.",
      );
    }
  }

  if (isAuthLoading || isLoading || !user) {
    return (
      <main className="flex min-h-screen items-center justify-center">
        <p className="text-sm text-muted">Loading project workspace...</p>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-background">
      <header className="border-b border-border bg-surface">
        <Container>
          <div className="flex min-h-16 items-center justify-between gap-4">
            <Link
              href="/dashboard"
              className="text-xl font-bold tracking-tight"
            >
              CodeSage <span className="text-primary">AI</span>
            </Link>
            <div className="flex items-center gap-3">
              <ThemeToggle />
              <Button
                size="sm"
                variant="outline"
                onClick={() => router.push("/dashboard")}
              >
                Dashboard
              </Button>
            </div>
          </div>
        </Container>
      </header>

      <Container>
        <section className="py-8">
          <Link
            href="/dashboard"
            className="text-sm text-muted hover:text-primary"
          >
            ← Back to projects
          </Link>

          <div className="mt-5 flex flex-wrap items-start justify-between gap-4">
            <div>
              <Badge variant="primary">Project workspace</Badge>
              <h1 className="mt-3 text-3xl font-bold">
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
                    if (file) void handleUpload(file, false);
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
                    if (file) void handleUpload(file, true);
                    event.currentTarget.value = "";
                  }}
                />
              </label>
            </div>
          </div>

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

          {showEditProject && (
            <Card className="mt-6" padding="lg">
              <h2 className="font-semibold">Edit project details</h2>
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
                <Button type="submit" disabled={isUpdatingProject}>
                  {isUpdatingProject ? "Saving..." : "Save project"}
                </Button>
              </form>
            </Card>
          )}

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

          <div className="mt-8 grid gap-5 lg:grid-cols-[300px_minmax(0,1fr)]">
            <Card padding="none">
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
                      className={`mb-1 flex items-center gap-2 rounded-lg px-2 py-2 ${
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
                        className="rounded px-2 py-1 text-xs text-danger hover:bg-danger/10"
                      >
                        Delete
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </Card>

            <Card padding="none" className="min-w-0 overflow-hidden">
              {selectedFile ? (
                <>
                  <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border px-4 py-3">
                    <div className="min-w-0">
                      <h2 className="truncate text-sm font-semibold">
                        {selectedFile.path}
                      </h2>
                      <p className="text-xs text-muted">
                        {selectedFile.language}
                      </p>
                    </div>
                    <Button
                      size="sm"
                      onClick={() => void handleSaveFile()}
                      disabled={isSaving}
                    >
                      {isSaving ? "Saving..." : "Save changes"}
                    </Button>
                  </div>
                  <textarea
                    value={content}
                    onChange={(event) => setContent(event.target.value)}
                    spellCheck={false}
                    className="min-h-137.5 w-full resize-y bg-surface p-4 font-mono text-sm leading-6 text-foreground outline-none"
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
      </Container>
    </main>
  );
}
