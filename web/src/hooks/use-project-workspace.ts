"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type FormEvent,
} from "react";
import { useReviewPolling } from "@/hooks/use-review-polling";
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

interface StoredEditorState {
  openFileIds: string[];
  selectedFileId: string | null;
  drafts: Record<string, string>;
}

interface UseProjectWorkspaceOptions {
  projectId: string;
  enabled: boolean;
  onProjectDeleted: () => void;
}

export function useProjectWorkspace({
  projectId,
  enabled,
  onProjectDeleted,
}: UseProjectWorkspaceOptions) {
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
  const [restoredProjectId, setRestoredProjectId] = useState<string | null>(
    null,
  );
  const [isSaving, setIsSaving] = useState(false);
  const [isUpdatingProject, setIsUpdatingProject] = useState(false);
  const [isDeletingProject, setIsDeletingProject] = useState(false);
  const [isStartingReview, setIsStartingReview] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadType, setUploadType] = useState<"file" | "zip" | null>(null);
  const [uploadStatus, setUploadStatus] = useState("");
  const uploadInProgress = useRef(false);
  const reviewInProgress = useRef(false);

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
    if (!enabled) return;

    let active = true;

    async function initializeWorkspace() {
      try {
        const [projectData, fileData] = await Promise.all([
          getProject(projectId),
          listProjectFiles(projectId),
        ]);

        if (!active) return;

        setProject(projectData);
        setFiles(fileData);

        const storageKey = `codesage:project-workspace:${projectId}:editor-state`;
        const validFileIds = new Set(fileData.map((file) => file.id));

        let savedState: StoredEditorState | null = null;

        try {
          const raw = sessionStorage.getItem(storageKey);

          if (raw) {
            const parsed: unknown = JSON.parse(raw);

            if (
              parsed &&
              typeof parsed === "object" &&
              "openFileIds" in parsed &&
              Array.isArray(parsed.openFileIds) &&
              "drafts" in parsed &&
              parsed.drafts &&
              typeof parsed.drafts === "object"
            ) {
              savedState = {
                openFileIds: parsed.openFileIds.filter(
                  (id): id is string =>
                    typeof id === "string" && validFileIds.has(id),
                ),
                selectedFileId:
                  "selectedFileId" in parsed &&
                  typeof parsed.selectedFileId === "string" &&
                  validFileIds.has(parsed.selectedFileId)
                    ? parsed.selectedFileId
                    : null,
                drafts: Object.fromEntries(
                  Object.entries(parsed.drafts).filter(
                    ([id, value]) =>
                      validFileIds.has(id) && typeof value === "string",
                  ),
                ),
              };
            }
          }
        } catch {
          // Ignore unavailable or malformed saved editor state.
        }

        if (!savedState) {
          if (active) setRestoredProjectId(projectId);
          return;
        }

        const results = await Promise.allSettled(
          savedState.openFileIds.map((id) => getProjectFile(projectId, id)),
        );

        if (!active) return;

        const restoredTabs = results
          .filter(
            (result): result is PromiseFulfilledResult<ProjectFileContent> =>
              result.status === "fulfilled",
          )
          .map((result) => result.value);

        const restoredIds = new Set(restoredTabs.map((tab) => tab.id));

        const restoredDrafts = Object.fromEntries(
          Object.entries(savedState.drafts).filter(([id]) =>
            restoredIds.has(id),
          ),
        );

        const restoredSelected =
          restoredTabs.find((tab) => tab.id === savedState?.selectedFileId) ??
          restoredTabs[0] ??
          null;

        setOpenTabs(restoredTabs);
        setFileDrafts(restoredDrafts);
        setSelectedFile(restoredSelected);

        if (restoredSelected) {
          const draft = restoredDrafts[restoredSelected.id];

          setContent(draft ?? restoredSelected.content);
          setIsEditingFile(
            draft !== undefined && draft !== restoredSelected.content,
          );
        }

        setRestoredProjectId(projectId);
      } catch (err) {
        if (!active) return;

        setError(
          err instanceof ApiError
            ? err.message
            : "Unable to load project workspace.",
        );
      } finally {
        if (active) setIsLoading(false);
      }
    }

    void initializeWorkspace();

    return () => {
      active = false;
    };
  }, [enabled, projectId]);

  useEffect(() => {
    if (!enabled || isLoading || restoredProjectId !== projectId) return;

    const storageKey = `codesage:project-workspace:${projectId}:editor-state`;

    const activeDrafts = { ...fileDrafts };

    if (selectedFile && content !== selectedFile.content) {
      activeDrafts[selectedFile.id] = content;
    }

    const openIds = new Set(openTabs.map((tab) => tab.id));

    const savedState: StoredEditorState = {
      openFileIds: openTabs.map((tab) => tab.id),
      selectedFileId: selectedFile?.id ?? null,
      drafts: Object.fromEntries(
        Object.entries(activeDrafts).filter(([id]) => openIds.has(id)),
      ),
    };

    try {
      sessionStorage.setItem(storageKey, JSON.stringify(savedState));
    } catch {
      // Editor remains usable when browser storage is unavailable or full.
    }
  }, [
    enabled,
    isLoading,
    restoredProjectId,
    projectId,
    openTabs,
    selectedFile,
    fileDrafts,
    content,
  ]);

  async function handleStartReview() {
    if (files.length === 0) {
      setError("Add at least one source file before starting a review.");
      return;
    }

    setError("");
    setMessage("");
    reviewInProgress.current = true;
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
      reviewInProgress.current = false;
      setIsStartingReview(false);
    }
  }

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
      onProjectDeleted();
    } catch (err) {
      setError(
        err instanceof ApiError ? err.message : "Unable to delete project.",
      );
      setIsDeletingProject(false);
    }
  }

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
    if (uploadInProgress.current) return;

    uploadInProgress.current = true;
    setIsUploading(true);
    setUploadType(isZip ? "zip" : "file");
    setUploadStatus(
      isZip ? "Uploading and processing ZIP..." : "Uploading file...",
    );
    setError("");
    setMessage("");

    try {
      let uploadedCount = 1;

      if (isZip) {
        const result = await uploadZip(projectId, file);
        uploadedCount = result.fileCount;
      } else {
        await uploadFile(projectId, file);
      }

      setUploadStatus("Refreshing project files...");
      await loadWorkspace();

      setMessage(
        isZip
          ? `${uploadedCount} files uploaded successfully.`
          : "File uploaded successfully.",
      );
    } catch (err) {
      setError(
        err instanceof ApiError ? err.message : "Unable to upload file.",
      );
    } finally {
      uploadInProgress.current = false;
      setIsUploading(false);
      setUploadType(null);
      setUploadStatus("");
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

  return {
    project,
    setProject,
    files,
    setFiles,
    selectedFile,
    setSelectedFile,
    openTabs,
    setOpenTabs,
    fileDrafts,
    setFileDrafts,
    fileSearch,
    setFileSearch,
    content,
    setContent,
    newPath,
    setNewPath,
    newContent,
    setNewContent,
    showPasteForm,
    setShowPasteForm,
    showEditProject,
    setShowEditProject,
    editName,
    setEditName,
    editDescription,
    setEditDescription,
    isEditingFile,
    setIsEditingFile,
    isLoading,
    isSaving,
    isUpdatingProject,
    isDeletingProject,
    isStartingReview,
    isUploading,
    uploadType,
    uploadStatus,
    error,
    setError,
    message,
    setMessage,
    reviewJob,
    historyRefreshKey,
    isProjectDirty,
    editorLanguage,
    isFileDirty,
    unsavedFilePaths,
    filteredFiles,
    handleStartReview,
    handleOpenEditProject,
    handleUpdateProject,
    handleDeleteProject,
    handleSelectFile,
    handleSaveFile,
    handleCloseTab,
    handlePasteCode,
    handleUpload,
    handleDeleteFile,
  };
}

