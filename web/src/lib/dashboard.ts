import { apiRequest } from "@/lib/api";

export type DashboardStatsData = {
  totalProjects: number;
  totalFiles: number;
  totalSnapshots: number;
  totalReviews: number;
  successfulReviews: number;
  partialReviews: number;
  failedReviews: number;
  queuedReviews: number;
  processingReviews: number;
};

export type SeverityBreakdown = {
  CRITICAL: number;
  HIGH: number;
  MEDIUM: number;
  LOW: number;
  INFO: number;
};

export type DashboardActivity = {
  id: string;
  status: string;
  errorCode: string | null;
  createdAt: string;
  finishedAt: string | null;
  project: {
    id: string;
    name: string;
  };
  review: {
    id: string;
    status: string;
    summary: string;
    findingCount: number;
  } | null;
};

export type ProjectHealth = {
  id: string;
  name: string;
  fileCount: number;
  updatedAt: string;
  latestReviewStatus: string | null;
  findingCount: number;
  health: "NOT_REVIEWED" | "REVIEW_FAILED" | "HEALTHY" | "NEEDS_ATTENTION";
};

export type DashboardOverview = {
  stats: DashboardStatsData;
  severityBreakdown: SeverityBreakdown;
  recentActivity: DashboardActivity[];
  projectHealth: ProjectHealth[];
};

export async function getDashboardOverview(): Promise<DashboardOverview> {
  return apiRequest<DashboardOverview>("/dashboard/overview");
}
