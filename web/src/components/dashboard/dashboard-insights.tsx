"use client";

import Link from "next/link";
import {
  Activity,
  AlertTriangle,
  CheckCircle2,
  Clock3,
  FolderKanban,
  ShieldAlert,
  XCircle,
} from "lucide-react";
import type {
  DashboardActivity,
  DashboardOverview,
  ProjectHealth,
} from "@/lib/dashboard";

function formatDate(value: string) {
  return new Intl.DateTimeFormat(undefined, {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(value));
}

function HealthBadge({ health }: { health: ProjectHealth["health"] }) {
  const styles = {
    HEALTHY: "bg-success/10 text-success",
    NEEDS_ATTENTION: "bg-warning/10 text-warning",
    REVIEW_FAILED: "bg-danger/10 text-danger",
    NOT_REVIEWED: "bg-surface-elevated text-muted",
  };

  const labels = {
    HEALTHY: "Healthy",
    NEEDS_ATTENTION: "Needs attention",
    REVIEW_FAILED: "Review failed",
    NOT_REVIEWED: "Not reviewed",
  };

  return (
    <span
      className={`rounded-full px-2.5 py-1 text-[11px] font-semibold ${styles[health]}`}
    >
      {labels[health]}
    </span>
  );
}

function ActivityStatus({ activity }: { activity: DashboardActivity }) {
  if (activity.status === "FAILED") {
    return <span className="text-danger">Failed</span>;
  }

  if (activity.status === "PROCESSING") {
    return <span className="text-primary">Processing</span>;
  }

  if (activity.status === "QUEUED") {
    return <span className="text-muted">Queued</span>;
  }

  if (activity.review?.status === "PARTIAL") {
    return <span className="text-warning">Partial</span>;
  }

  return <span className="text-success">Completed</span>;
}

function ActivityIcon({ status }: { status: string }) {
  if (status === "FAILED") return <XCircle size={18} className="text-danger" />;
  if (status === "COMPLETED")
    return <CheckCircle2 size={18} className="text-success" />;
  if (status === "PROCESSING")
    return <Activity size={18} className="text-primary" />;
  return <Clock3 size={18} className="text-muted" />;
}

export function DashboardInsights({
  overview,
}: {
  overview: DashboardOverview;
}) {
  const severityItems = [
    { label: "Critical", key: "CRITICAL", color: "bg-danger" },
    { label: "High", key: "HIGH", color: "bg-orange-500" },
    { label: "Medium", key: "MEDIUM", color: "bg-warning" },
    { label: "Low", key: "LOW", color: "bg-blue-400" },
    { label: "Info", key: "INFO", color: "bg-muted" },
  ] as const;

  const totalFindings = Object.values(overview.severityBreakdown).reduce(
    (sum, count) => sum + count,
    0,
  );

  return (
    <section className="mt-10 space-y-8">
      <div className="grid gap-5 xl:grid-cols-[1.1fr_0.9fr]">
        <div className="rounded-2xl border border-border bg-surface p-5 sm:p-6">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-danger/10 text-danger">
              <ShieldAlert size={20} />
            </div>
            <div>
              <h2 className="font-bold">Finding severity</h2>
              <p className="text-xs text-muted">Across all your AI reviews</p>
            </div>
          </div>

          <div className="mt-7">
            <div className="flex items-end justify-between">
              <p className="text-3xl font-bold">{totalFindings}</p>
              <p className="text-xs text-muted">Total findings</p>
            </div>

            <div className="mt-4 flex h-3 overflow-hidden rounded-full bg-surface-elevated">
              {severityItems.map((item) => {
                const count = overview.severityBreakdown[item.key];
                const width = totalFindings ? (count / totalFindings) * 100 : 0;

                return (
                  <div
                    key={item.key}
                    className={`${item.color} transition-all`}
                    style={{ width: `${width}%` }}
                    title={`${item.label}: ${count}`}
                  />
                );
              })}
            </div>
          </div>

          <div className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-3">
            {severityItems.map((item) => (
              <div key={item.key} className="flex items-center gap-2">
                <span className={`h-2.5 w-2.5 rounded-full ${item.color}`} />
                <div>
                  <p className="text-xs text-muted">{item.label}</p>
                  <p className="font-semibold">
                    {overview.severityBreakdown[item.key]}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="rounded-2xl border border-border bg-surface p-5 sm:p-6">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-warning/10 text-warning">
              <AlertTriangle size={20} />
            </div>
            <div>
              <h2 className="font-bold">Review queue</h2>
              <p className="text-xs text-muted">Current processing activity</p>
            </div>
          </div>

          <div className="mt-7 grid grid-cols-2 gap-4">
            <div className="rounded-xl border border-border p-4">
              <p className="text-xs text-muted">Queued</p>
              <p className="mt-2 text-3xl font-bold">
                {overview.stats.queuedReviews}
              </p>
            </div>

            <div className="rounded-xl border border-border p-4">
              <p className="text-xs text-muted">Processing</p>
              <p className="mt-2 text-3xl font-bold text-primary">
                {overview.stats.processingReviews}
              </p>
            </div>
          </div>

          <p className="mt-5 text-xs leading-5 text-muted">
            Review metrics are calculated from your stored review jobs and
            analysis results.
          </p>
        </div>
      </div>

      <div className="grid gap-5 xl:grid-cols-2">
        <div className="rounded-2xl border border-border bg-surface p-5 sm:p-6">
          <div className="mb-6 flex items-center justify-between gap-3">
            <div>
              <h2 className="font-bold">Recent activity</h2>
              <p className="mt-1 text-xs text-muted">
                Your latest AI review jobs
              </p>
            </div>
            <Activity size={19} className="text-muted" />
          </div>

          {overview.recentActivity.length === 0 ? (
            <div className="rounded-xl border border-dashed border-border px-4 py-10 text-center">
              <Activity className="mx-auto text-muted" size={25} />
              <p className="mt-3 text-sm font-medium">No review activity yet</p>
              <p className="mt-1 text-xs text-muted">
                Run your first AI review to see activity here.
              </p>
            </div>
          ) : (
            <div className="space-y-1">
              {overview.recentActivity.map((activity) => (
                <div
                  key={activity.id}
                  className="flex items-start gap-3 rounded-xl p-3 transition-colors hover:bg-surface-elevated"
                >
                  <div className="mt-0.5">
                    <ActivityIcon status={activity.status} />
                  </div>

                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold">
                      {activity.project.name}
                    </p>
                    <p className="mt-1 line-clamp-2 text-xs leading-5 text-muted">
                      {activity.review?.summary ??
                        activity.errorCode ??
                        "Review is being processed."}
                    </p>
                    <p className="mt-2 text-[11px] text-muted">
                      {formatDate(activity.createdAt)}
                    </p>
                  </div>

                  <div className="shrink-0 text-xs font-semibold">
                    <ActivityStatus activity={activity} />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="rounded-2xl border border-border bg-surface p-5 sm:p-6">
          <div className="mb-6 flex items-center justify-between gap-3">
            <div>
              <h2 className="font-bold">Project health</h2>
              <p className="mt-1 text-xs text-muted">
                Latest review per project
              </p>
            </div>
            <FolderKanban size={19} className="text-muted" />
          </div>

          {overview.projectHealth.length === 0 ? (
            <div className="rounded-xl border border-dashed border-border px-4 py-10 text-center">
              <FolderKanban className="mx-auto text-muted" size={25} />
              <p className="mt-3 text-sm font-medium">No projects available</p>
              <p className="mt-1 text-xs text-muted">
                Create a project to start tracking its health.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {overview.projectHealth.map((project) => (
                <Link
                  key={project.id}
                  href={`/projects/${project.id}`}
                  className="flex items-center justify-between gap-3 rounded-xl border border-border p-3 transition-colors hover:border-primary/40 hover:bg-surface-elevated"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold">
                      {project.name}
                    </p>
                    <p className="mt-1 text-xs text-muted">
                      {project.fileCount} files · {project.findingCount}{" "}
                      findings
                    </p>
                  </div>

                  <HealthBadge health={project.health} />
                </Link>
              ))}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
