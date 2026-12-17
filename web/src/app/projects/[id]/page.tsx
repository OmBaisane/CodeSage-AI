"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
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
import { AiAssistant } from "@/components/projects/ai-assistant";

import { ReviewPanel } from "@/components/reviews/review-panel";
import { ReviewHistory } from "@/components/reviews/review-history";
import { WorkspaceFileExplorer } from "@/components/projects/workspace/workspace-file-explorer";
import { WorkspaceEditor } from "@/components/projects/workspace/workspace-editor";
import { WorkspaceHeader } from "@/components/projects/workspace/workspace-header";
import { WorkspaceProjectForm } from "@/components/projects/workspace/workspace-project-form";
import { WorkspacePasteForm } from "@/components/projects/workspace/workspace-paste-form";
import { WorkspaceFeedback } from "@/components/projects/workspace/workspace-feedback";

export default function ProjectWorkspacePage() {
  const params = useParams<{ id: string }>();
  const projectId = params.id;
  const router = useRouter();

  const { user, isLoading: isAuthLoading } = useAuth();
  const { reviewJob, startPolling } = useReviewPolling(projectId);

  const [project, setProject] = useState<Project | null>(null);
  const [files, setFiles] = useState<ProjectFile[]>([]);
  const [selectedFile, setSelectedFile] = useState<ProjectFileContent | null>(
    null,
  );
  const [openTabs, setOpenTabs] = useState<ProjectFileContent[]>([]);
  const [fileDrafts, setFileDrafts] = useState<Record<string, string>>({});
  const [fileSearch, setFileSearch] = useState("");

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

  const unsavedFilePaths = files
    .filter((file) => {
      const originalContent = openTabs.find(
        (tab) => tab.id === file.id,
      )?.content;
      return (
        fileDrafts[file.id] !== undefined &&
        fileDrafts[file.id] !== originalContent
      );
    })
    .map((file) => file.path);
  const filteredFiles = files.filter((file) =>
    file.path.toLowerCase().includes(fileSearch.trim().toLowerCase()),
  );

  // ==========================================
  // PAGE
  // ==========================================

  return (
    <AppShell title={project?.name ?? "Project"} subtitle="Project workspace">
      <section className="py-8">
        <Link
          href="/projects"
          className="text-sm text-muted hover:text-primary"
        >
          ← Back to projects
        </Link>
        <WorkspaceHeader
          project={project}
          showEditProject={showEditProject}
          showPasteForm={showPasteForm}
          isDeletingProject={isDeletingProject}
          onToggleEdit={handleOpenEditProject}
          onDeleteProject={() => void handleDeleteProject()}
          onTogglePaste={() => setShowPasteForm((value) => !value)}
          onUpload={(file, isZip) => void handleUpload(file, isZip)}
        />
        <WorkspaceProjectForm
          show={showEditProject}
          isProjectDirty={isProjectDirty}
          isUpdatingProject={isUpdatingProject}
          editName={editName}
          editDescription={editDescription}
          onNameChange={setEditName}
          onDescriptionChange={setEditDescription}
          onSubmit={handleUpdateProject}
          onCancel={() => {
            setEditName(project?.name ?? "");
            setEditDescription(project?.description ?? "");
            setShowEditProject(false);
          }}
        />
        <WorkspaceFeedback error={error} message={message} />

        {/* AI REVIEW */}

        <ReviewPanel
          projectId={projectId}
          unsavedFilePaths={unsavedFilePaths}
          onFileApplied={(updatedFile) => {
            setFiles((current) =>
              current.map((file) =>
                file.id === updatedFile.id ? { ...file, ...updatedFile } : file,
              ),
            );
            setOpenTabs((current) =>
              current.map((tab) =>
                tab.id === updatedFile.id ? updatedFile : tab,
              ),
            );
            setSelectedFile((current) =>
              current?.id === updatedFile.id ? updatedFile : current,
            );
            setFileDrafts((current) => {
              const next = { ...current };
              delete next[updatedFile.id];
              return next;
            });
          }}
          fileCount={files.length}
          reviewJob={reviewJob}
          isStartingReview={isStartingReview}
          onStartReview={() => void handleStartReview()}
        />

        <ReviewHistory projectId={projectId} refreshKey={historyRefreshKey} />

        <AiAssistant
          projectId={projectId}
          projectName={project?.name ?? "Project"}
        />

        <WorkspacePasteForm
          show={showPasteForm}
          newPath={newPath}
          newContent={newContent}
          onPathChange={setNewPath}
          onContentChange={setNewContent}
          onSubmit={handlePasteCode}
        />

        {/* PROJECT FILES AND EDITOR */}

        <div className="mt-8 grid min-w-0 grid-cols-1 gap-5 lg:grid-cols-[300px_minmax(0,1fr)]">
          <WorkspaceFileExplorer
            files={files}
            filteredFiles={filteredFiles}
            fileSearch={fileSearch}
            selectedFile={selectedFile}
            onSearchChange={setFileSearch}
            onSelectFile={(file) => void handleSelectFile(file)}
            onDeleteFile={(file) => void handleDeleteFile(file)}
          />
          <WorkspaceEditor
            selectedFile={selectedFile}
            openTabs={openTabs}
            fileDrafts={fileDrafts}
            content={content}
            editorLanguage={editorLanguage}
            isEditingFile={isEditingFile}
            isFileDirty={isFileDirty}
            isSaving={isSaving}
            onSelectFile={(file) => void handleSelectFile(file)}
            onCloseTab={handleCloseTab}
            onContentChange={(nextContent) => {
              setContent(nextContent);
              if (selectedFile) {
                setFileDrafts((current) => ({
                  ...current,
                  [selectedFile.id]: nextContent,
                }));
              }
            }}
            onCancel={() => {
              if (!selectedFile) return;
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
            onEdit={() => {
              setIsEditingFile(true);
              setMessage("");
              setError("");
            }}
            onSave={() => void handleSaveFile()}
          />
        </div>
      </section>
    </AppShell>
  );
}
