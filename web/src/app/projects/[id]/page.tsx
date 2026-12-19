"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";

import { useAuth } from "@/components/auth-provider";
import { AppShell } from "@/components/layout/app-shell";
import { useProjectWorkspace } from "@/hooks/use-project-workspace";

import { WorkspaceHeader } from "@/components/projects/workspace/workspace-header";
import { WorkspaceProjectForm } from "@/components/projects/workspace/workspace-project-form";
import { WorkspaceFeedback } from "@/components/projects/workspace/workspace-feedback";
import { WorkspaceNavigation } from "@/components/projects/workspace/workspace-navigation";
import { WorkspaceOverview } from "@/components/projects/workspace/workspace-overview";
import { WorkspaceEditorSection } from "@/components/projects/workspace/workspace-editor-section";
import { WorkspaceReviewSection } from "@/components/projects/workspace/workspace-review-section";
import { WorkspaceHistorySection } from "@/components/projects/workspace/workspace-history-section";
import { WorkspaceAssistantSection } from "@/components/projects/workspace/workspace-assistant-section";
import { WorkspaceSettingsSection } from "@/components/projects/workspace/workspace-settings-section";
import type { WorkspaceTab } from "@/components/projects/workspace/workspace-types";

export default function ProjectWorkspacePage() {
  const params = useParams<{ id: string }>();
  const projectId = params.id;
  const router = useRouter();

  const { user, isLoading: isAuthLoading } = useAuth();

  useEffect(() => {
    if (!isAuthLoading && !user) {
      router.replace("/login");
    }
  }, [isAuthLoading, user, router]);

  const [activeWorkspaceTab, setActiveWorkspaceTab] =
    useState<WorkspaceTab>("overview");

  const [restoredTabProjectId, setRestoredTabProjectId] = useState<
    string | null
  >(null);

  useEffect(() => {
    let active = true;

    const restoreTab = () => {
      if (!active) return;

      const storageKey = `codesage:project-workspace:${projectId}:active-tab`;
      const validTabs: WorkspaceTab[] = [
        "overview",
        "editor",
        "review",
        "history",
        "assistant",
        "settings",
      ];

      try {
        const savedTab = sessionStorage.getItem(storageKey);

        if (savedTab && validTabs.includes(savedTab as WorkspaceTab)) {
          setActiveWorkspaceTab(savedTab as WorkspaceTab);
        }
      } catch {
        // Continue with Overview when session storage is unavailable.
      }

      setRestoredTabProjectId(projectId);
    };

    queueMicrotask(restoreTab);

    return () => {
      active = false;
    };
  }, [projectId]);

  useEffect(() => {
    if (restoredTabProjectId !== projectId) return;

    try {
      sessionStorage.setItem(
        `codesage:project-workspace:${projectId}:active-tab`,
        activeWorkspaceTab,
      );
    } catch {
      // Workspace navigation remains functional without session storage.
    }
  }, [activeWorkspaceTab, projectId, restoredTabProjectId]);

  const workspace = useProjectWorkspace({
    projectId,
    enabled: !isAuthLoading && !!user,
    onProjectDeleted: () => router.push("/projects"),
  });

  const {
    project,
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
  } = workspace;

  if (isAuthLoading || isLoading || !user) {
    return (
      <main className="flex min-h-screen items-center justify-center">
        <p className="text-sm text-muted">Loading project workspace...</p>
      </main>
    );
  }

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
          isUploading={isUploading}
          uploadType={uploadType}
          uploadStatus={uploadStatus}
          onToggleEdit={() => {
            setActiveWorkspaceTab("settings");
            handleOpenEditProject();
          }}
          onDeleteProject={() => void handleDeleteProject()}
          onTogglePaste={() => {
            setActiveWorkspaceTab("editor");
            setShowPasteForm((value) => !value);
          }}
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

        <WorkspaceNavigation
          activeTab={activeWorkspaceTab}
          onTabChange={setActiveWorkspaceTab}
        />

        <WorkspaceOverview
          fileCount={files.length}
          openTabCount={openTabs.length}
          unsavedCount={unsavedFilePaths.length}
          latestReview={reviewJob?.status ?? "Not started"}
          onNavigate={setActiveWorkspaceTab}
        />

        <WorkspaceEditorSection
          active={activeWorkspaceTab === "editor"}
          pasteProps={{
            show: showPasteForm,
            newPath,
            newContent,
            onPathChange: setNewPath,
            onContentChange: setNewContent,
            onSubmit: handlePasteCode,
          }}
          explorerProps={{
            files,
            filteredFiles,
            fileSearch,
            selectedFile,
            onSearchChange: setFileSearch,
            onSelectFile: (file) => void handleSelectFile(file),
            onDeleteFile: (file) => void handleDeleteFile(file),
          }}
          editorProps={{
            selectedFile,
            openTabs,
            fileDrafts,
            content,
            editorLanguage,
            isEditingFile,
            isFileDirty,
            isSaving,
            onSelectFile: (file) => void handleSelectFile(file),
            onCloseTab: handleCloseTab,
            onContentChange: (nextContent) => {
              setContent(nextContent);
              if (selectedFile) {
                setFileDrafts((current) => ({
                  ...current,
                  [selectedFile.id]: nextContent,
                }));
              }
            },
            onCancel: () => {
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
            },
            onEdit: () => {
              setIsEditingFile(true);
              setMessage("");
              setError("");
            },
            onSave: () => void handleSaveFile(),
          }}
        />

        <WorkspaceReviewSection
          active={activeWorkspaceTab === "review"}
          reviewProps={{
            projectId,
            unsavedFilePaths,
            onFileApplied: (updatedFile) => {
              setFiles((current) =>
                current.map((file) =>
                  file.id === updatedFile.id
                    ? { ...file, ...updatedFile }
                    : file,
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
            },
            fileCount: files.length,
            reviewJob,
            isStartingReview,
            onStartReview: () => void handleStartReview(),
          }}
        />

        <WorkspaceHistorySection
          active={activeWorkspaceTab === "history"}
          projectId={projectId}
          refreshKey={historyRefreshKey}
        />

        <WorkspaceAssistantSection
          active={activeWorkspaceTab === "assistant"}
          projectId={projectId}
          projectName={project?.name ?? "Project"}
        />

        <WorkspaceSettingsSection
          active={activeWorkspaceTab === "settings"}
          showEditProject={showEditProject}
          formProps={{
            show: showEditProject,
            isProjectDirty,
            isUpdatingProject,
            editName,
            editDescription,
            onNameChange: setEditName,
            onDescriptionChange: setEditDescription,
            onSubmit: handleUpdateProject,
            onCancel: () => {
              setEditName(project?.name ?? "");
              setEditDescription(project?.description ?? "");
              setShowEditProject(false);
            },
          }}
          onEdit={handleOpenEditProject}
          isDeletingProject={isDeletingProject}
          onDelete={() => void handleDeleteProject()}
        />
      </section>
    </AppShell>
  );
}

