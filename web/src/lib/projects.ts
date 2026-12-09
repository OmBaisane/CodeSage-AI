import { apiRequest } from "./api";

export interface Project {
  id: string;
  name: string;
  description: string | null;
  createdAt: string;
  updatedAt: string;
  _count: {
    files: number;
    snapshots: number;
  };
}

export interface CreateProjectInput {
  name: string;
  description?: string | null;
}

export interface UpdateProjectInput {
  name?: string;
  description?: string | null;
}

export interface ProjectFile {
  id: string;
  projectId: string;
  path: string;
  language: string;
  sizeBytes: number;
  contentHash: string;
  createdAt: string;
  updatedAt: string;
}

export interface ProjectFileContent extends ProjectFile {
  content: string;
}

export interface PasteCodeInput {
  path: string;
  content: string;
}

export interface UploadZipResponse {
  message: string;
  fileCount: number;
  files: ProjectFile[];
}

interface DeleteProjectResponse {
  message: string;
}

export async function listProjects(): Promise<Project[]> {
  return apiRequest<Project[]>("/projects");
}

export async function createProject(
  input: CreateProjectInput,
): Promise<Project> {
  return apiRequest<Project>("/projects", {
    method: "POST",
    body: input,
  });
}

export async function getProject(id: string): Promise<Project> {
  return apiRequest<Project>(`/projects/${id}`);
}

export async function updateProject(
  id: string,
  input: UpdateProjectInput,
): Promise<Project> {
  return apiRequest<Project>(`/projects/${id}`, {
    method: "PATCH",
    body: input,
  });
}

export async function deleteProject(id: string): Promise<void> {
  await apiRequest<DeleteProjectResponse>(`/projects/${id}`, {
    method: "DELETE",
  });
}

export async function listProjectFiles(
  projectId: string,
): Promise<ProjectFile[]> {
  return apiRequest<ProjectFile[]>(`/projects/${projectId}/files`);
}

export async function getProjectFile(
  projectId: string,
  fileId: string,
): Promise<ProjectFileContent> {
  return apiRequest<ProjectFileContent>(
    `/projects/${projectId}/files/${fileId}`,
  );
}

export async function deleteProjectFile(
  projectId: string,
  fileId: string,
): Promise<void> {
  await apiRequest<DeleteProjectResponse>(
    `/projects/${projectId}/files/${fileId}`,
    { method: "DELETE" },
  );
}

export async function pasteCode(
  projectId: string,
  input: PasteCodeInput,
): Promise<ProjectFile> {
  return apiRequest<ProjectFile>(`/projects/${projectId}/files/paste`, {
    method: "POST",
    body: input,
  });
}

export async function uploadFile(
  projectId: string,
  file: File,
): Promise<ProjectFile> {
  const formData = new FormData();
  formData.append("file", file);

  return apiRequest<ProjectFile>(`/projects/${projectId}/files/upload`, {
    method: "POST",
    body: formData,
  });
}

export async function uploadZip(
  projectId: string,
  file: File,
): Promise<UploadZipResponse> {
  const formData = new FormData();
  formData.append("file", file);

  return apiRequest<UploadZipResponse>(
    `/projects/${projectId}/files/upload-zip`,
    {
      method: "POST",
      body: formData,
    },
  );
}
