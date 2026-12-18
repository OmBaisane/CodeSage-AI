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

export type ReviewJobStatus =
  | "QUEUED"
  | "PROCESSING"
  | "COMPLETED"
  | "FAILED"
  | "CANCELLED";

export type ReviewStatus = "COMPLETED" | "PARTIAL";

export type FindingSeverity = "CRITICAL" | "HIGH" | "MEDIUM" | "LOW" | "INFO";

export type FindingCategory =
  | "CORRECTNESS"
  | "SECURITY"
  | "RELIABILITY"
  | "MAINTAINABILITY"
  | "PERFORMANCE";

export interface ReviewFinding {
  id: string;
  category: FindingCategory;
  severity: FindingSeverity;
  title: string;
  description: string;
  filePath: string;
  startLine: number | null;
  endLine: number | null;
  evidence: string | null;
  suggestion: string | null;
  createdAt?: string;
}

export interface ReviewValidationResult {
  id?: string;
  checkName: string;
  status: "PASSED" | "FAILED";
  message: string;
  createdAt?: string;
}

export interface Review {
  id: string;
  status: ReviewStatus;
  summary: string;
  model: string;
  createdAt: string;
  findings: ReviewFinding[];
  validationResults: ReviewValidationResult[];
}

export interface ReviewHistoryItem {
  id: string;
  status: ReviewStatus;
  summary: string;
  model: string;
  createdAt: string;
  job: {
    id: string;
    status: ReviewJobStatus;
    attempts: number;
    createdAt: string;
    finishedAt: string | null;
  };
  _count: {
    findings: number;
  };
}

export interface ReviewHistoryResponse {
  data: ReviewHistoryItem[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

export interface ReviewDetail extends Review {
  job: {
    id: string;
    status: ReviewJobStatus;
    attempts: number;
    createdAt: string;
    finishedAt: string | null;
  };
}

export interface CreateReviewResponse {
  message: string;
  job: {
    id: string;
    snapshotId: string;
    status: ReviewJobStatus;
    attempts: number;
    createdAt: string;
  };
  snapshot: {
    id: string;
    sourceHash: string;
    fileCount: number;
    totalBytes: number;
  };
}

export interface ReviewJobResponse {
  id: string;
  status: ReviewJobStatus;
  attempts: number;
  errorCode: string | null;
  createdAt: string;
  startedAt: string | null;
  finishedAt: string | null;
  review: Review | null;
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

// ==========================================
// AI CODE REVIEW
// ==========================================

export async function createProjectReview(
  projectId: string,
): Promise<CreateReviewResponse> {
  return apiRequest<CreateReviewResponse>(`/projects/${projectId}/reviews`, {
    method: "POST",
  });
}

export async function getProjectReviewJob(
  projectId: string,
  jobId: string,
): Promise<ReviewJobResponse> {
  return apiRequest<ReviewJobResponse>(
    `/projects/${projectId}/reviews/jobs/${jobId}`,
  );
}

export async function listProjectReviewHistory(
  projectId: string,
  page = 1,
  limit = 10,
  filters: ReviewHistoryFilters = {},
): Promise<ReviewHistoryResponse> {
  const params = new URLSearchParams({
    page: String(page),
    limit: String(limit),
  });

  if (filters.search?.trim()) params.set("search", filters.search.trim());
  if (filters.status) params.set("status", filters.status);
  if (filters.severity) params.set("severity", filters.severity);
  if (filters.from) params.set("from", filters.from);
  if (filters.to) params.set("to", filters.to);

  return apiRequest<ReviewHistoryResponse>(
    `/projects/${projectId}/reviews?${params.toString()}`,
  );
}

export async function getProjectReviewInsights(
  projectId: string,
): Promise<ReviewInsights> {
  return apiRequest<ReviewInsights>(`/projects/${projectId}/reviews/insights`);
}

export async function compareProjectReviews(
  projectId: string,
  reviewIds: string[],
): Promise<ReviewComparison> {
  const params = new URLSearchParams({ ids: reviewIds.join(",") });

  return apiRequest<ReviewComparison>(
    `/projects/${projectId}/reviews/compare?${params.toString()}`,
  );
}

export async function getProjectReview(
  projectId: string,
  reviewId: string,
): Promise<ReviewDetail> {
  return apiRequest<ReviewDetail>(`/projects/${projectId}/reviews/${reviewId}`);
}

export interface ReviewHistoryFilters {
  search?: string;
  status?: "COMPLETED" | "PARTIAL";
  severity?: "CRITICAL" | "HIGH" | "MEDIUM" | "LOW" | "INFO";
  from?: string;
  to?: string;
}

export interface ReviewSeverityBreakdown {
  CRITICAL: number;
  HIGH: number;
  MEDIUM: number;
  LOW: number;
  INFO: number;
}

export interface ReviewInsights {
  totalReviews: number;
  completedReviews: number;
  partialReviews: number;
  totalFindings: number;
  averageFindingsPerReview: number;
  severityBreakdown: ReviewSeverityBreakdown;
}

export interface ReviewComparisonItem {
  id: string;
  status: ReviewStatus;
  createdAt: string;
  summary: string;
  findingCount: number;
  severityBreakdown: ReviewSeverityBreakdown;
  validationResults: {
    checkName: string;
    status: string;
  }[];
}

export interface ReviewComparison {
  previous: ReviewComparisonItem;
  current: ReviewComparisonItem;
  difference: {
    findingCount: number;
    severityBreakdown: ReviewSeverityBreakdown;
  };
}
// AI FIX ASSISTANT API
export type FixProposalStatus = "PENDING" | "APPLIED" | "REJECTED" | "STALE";

export interface FixProposal {
  id: string;
  findingId: string;
  filePath: string;
  originalHash: string;
  originalContent: string;
  proposedContent: string;
  explanation: string;
  impact: string;
  instructions: string;
  changeSummary: string;
  status: FixProposalStatus;
  appliedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface ApplyFixResponse {
  message: string;
  file: ProjectFileContent;
}

export async function getLatestFixProposal(
  projectId: string,
  reviewId: string,
  findingId: string,
): Promise<FixProposal | null> {
  return apiRequest<FixProposal | null>(
    `/projects/${projectId}/reviews/${reviewId}/findings/${findingId}/fixes`,
  );
}

export async function createFixProposal(
  projectId: string,
  reviewId: string,
  findingId: string,
): Promise<FixProposal> {
  return apiRequest<FixProposal>(
    `/projects/${projectId}/reviews/${reviewId}/findings/${findingId}/fixes`,
    { method: "POST" },
  );
}

export async function applyFixProposal(
  projectId: string,
  proposalId: string,
): Promise<ApplyFixResponse> {
  return apiRequest<ApplyFixResponse>(
    `/projects/${projectId}/fixes/${proposalId}/apply`,
    { method: "POST" },
  );
}

export async function rejectFixProposal(
  projectId: string,
  proposalId: string,
): Promise<{ message: string }> {
  return apiRequest<{ message: string }>(
    `/projects/${projectId}/fixes/${proposalId}/reject`,
    { method: "POST" },
  );
}

// ==========================================
// AI PROJECT ASSISTANT API
// ==========================================

export interface AiConversation {
  id: string;
  title: string;
  createdAt: string;
  updatedAt: string;
  _count?: {
    messages: number;
  };
}

export interface AiMessage {
  id: string;
  role: "USER" | "ASSISTANT";
  content: string;
  createdAt: string;
}

export interface CreateAiConversationInput {
  title?: string;
}

export interface SendAiMessageInput {
  content: string;
}

export interface SendAiMessageResponse {
  userMessage: AiMessage;
  assistantMessage: AiMessage;
}

export async function createAiConversation(
  projectId: string,
  input: CreateAiConversationInput = {},
): Promise<AiConversation> {
  return apiRequest<AiConversation>(
    `/projects/${projectId}/ai-assistant/conversations`,
    {
      method: "POST",
      body: input,
    },
  );
}

export async function listAiConversations(
  projectId: string,
): Promise<AiConversation[]> {
  return apiRequest<AiConversation[]>(
    `/projects/${projectId}/ai-assistant/conversations`,
  );
}

export async function getAiConversationMessages(
  projectId: string,
  conversationId: string,
): Promise<AiMessage[]> {
  return apiRequest<AiMessage[]>(
    `/projects/${projectId}/ai-assistant/conversations/${conversationId}/messages`,
  );
}

export async function sendAiMessage(
  projectId: string,
  conversationId: string,
  input: SendAiMessageInput,
): Promise<SendAiMessageResponse> {
  return apiRequest<SendAiMessageResponse>(
    `/projects/${projectId}/ai-assistant/conversations/${conversationId}/messages`,
    {
      method: "POST",
      body: input,
    },
  );
}
