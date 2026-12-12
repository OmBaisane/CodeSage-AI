"use client";

import { useCallback, useEffect, useState } from "react";
import { apiRequest, ApiError } from "@/lib/api";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

interface AdminOverview {
  users: {
    total: number;
    active: number;
    suspended: number;
  };
  projects: {
    total: number;
  };
  reviews: {
    total: number;
  };
  reviewJobs: {
    QUEUED: number;
    PROCESSING: number;
    COMPLETED: number;
    FAILED: number;
    CANCELLED: number;
  };
}

const jobStatuses = [
  {
    key: "QUEUED",
    label: "Queued",
    variant: "warning" as const,
    description: "Waiting to be processed",
  },
  {
    key: "PROCESSING",
    label: "Processing",
    variant: "info" as const,
    description: "Currently running",
  },
  {
    key: "COMPLETED",
    label: "Completed",
    variant: "success" as const,
    description: "Successfully finished",
  },
  {
    key: "FAILED",
    label: "Failed",
    variant: "danger" as const,
    description: "Processing failed",
  },
  {
    key: "CANCELLED",
    label: "Cancelled",
    variant: "default" as const,
    description: "Cancelled jobs",
  },
];

export default function AdminOverviewPage() {
  const [overview, setOverview] = useState<AdminOverview | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");

  const loadOverview = useCallback(async () => {
    setIsLoading(true);
    setError("");

    try {
      const result = await apiRequest<AdminOverview>("/admin/overview");

      setOverview(result);
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : "Unable to load administrator statistics.",
      );
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    let isActive = true;

    async function fetchOverview() {
      try {
        const result = await apiRequest<AdminOverview>("/admin/overview");

        if (isActive) {
          setOverview(result);
          setError("");
        }
      } catch (err) {
        if (isActive) {
          setError(
            err instanceof ApiError
              ? err.message
              : "Unable to load administrator statistics.",
          );
        }
      } finally {
        if (isActive) {
          setIsLoading(false);
        }
      }
    }

    void fetchOverview();

    return () => {
      isActive = false;
    };
  }, []);

  const statistics = [
    {
      label: "Total Users",
      value: overview?.users.total,
      detail: `${overview?.users.active ?? 0} active users`,
      icon: "◉",
    },
    {
      label: "Active Users",
      value: overview?.users.active,
      detail: "Currently active accounts",
      icon: "✓",
    },
    {
      label: "Suspended Users",
      value: overview?.users.suspended,
      detail: "Restricted accounts",
      icon: "⊘",
    },
    {
      label: "Total Projects",
      value: overview?.projects.total,
      detail: "Registered codebases",
      icon: "</>",
    },
    {
      label: "Total Reviews",
      value: overview?.reviews.total,
      detail: "AI code reviews",
      icon: "⌘",
    },
  ];

  return (
    <div>
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <Badge variant="primary">Admin dashboard</Badge>

          <h2 className="mt-4 text-3xl font-bold tracking-tight">Overview</h2>

          <p className="mt-2 text-sm text-muted">
            Monitor platform activity, users, projects and AI review jobs.
          </p>
        </div>

        <Button
          variant="outline"
          onClick={() => void loadOverview()}
          disabled={isLoading}
        >
          {isLoading ? "Refreshing..." : "↻ Refresh"}
        </Button>
      </div>

      {error && (
        <div
          role="alert"
          className="mt-6 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-danger/30 bg-danger/10 p-4 text-sm text-danger"
        >
          <span>{error}</span>

          <Button
            variant="outline"
            size="sm"
            onClick={() => void loadOverview()}
          >
            Try again
          </Button>
        </div>
      )}

      <section className="mt-8">
        <div className="mb-4">
          <h3 className="text-lg font-semibold">Platform statistics</h3>
          <p className="mt-1 text-sm text-muted">
            Key metrics across CodeSage AI.
          </p>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {statistics.map((statistic) => (
            <Card key={statistic.label}>
              <div className="flex items-start justify-between">
                <p className="text-sm font-medium text-muted">
                  {statistic.label}
                </p>

                <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary-subtle font-mono text-primary">
                  {statistic.icon}
                </span>
              </div>

              <p className="mt-4 text-3xl font-bold tracking-tight">
                {isLoading ? "—" : (statistic.value ?? 0).toLocaleString()}
              </p>

              <p className="mt-2 text-xs text-muted">{statistic.detail}</p>
            </Card>
          ))}
        </div>
      </section>

      <section className="mt-10">
        <div className="mb-4">
          <h3 className="text-lg font-semibold">Review job monitoring</h3>

          <p className="mt-1 text-sm text-muted">
            Current distribution of asynchronous AI review jobs.
          </p>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {jobStatuses.map((status) => (
            <Card key={status.key}>
              <div className="flex items-center justify-between gap-3">
                <Badge variant={status.variant}>{status.label}</Badge>

                <span className="text-xs text-muted">Review jobs</span>
              </div>

              <p className="mt-5 text-3xl font-bold">
                {isLoading
                  ? "—"
                  : (
                      overview?.reviewJobs[
                        status.key as keyof AdminOverview["reviewJobs"]
                      ] ?? 0
                    ).toLocaleString()}
              </p>

              <p className="mt-2 text-sm text-muted">{status.description}</p>
            </Card>
          ))}
        </div>
      </section>

      <Card className="mt-10" padding="lg">
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
          <div>
            <h3 className="font-semibold">System health snapshot</h3>

            <p className="mt-1 text-sm text-muted">
              Overview of current review processing activity.
            </p>
          </div>

          <Badge
            variant={
              (overview?.reviewJobs.FAILED ?? 0) > 0 ? "warning" : "success"
            }
          >
            {isLoading
              ? "Loading"
              : (overview?.reviewJobs.FAILED ?? 0) > 0
                ? "Failed jobs detected"
                : "No failed jobs"}
          </Badge>
        </div>

        <div className="mt-6 grid gap-5 sm:grid-cols-3">
          <div>
            <p className="text-sm text-muted">Queued</p>
            <p className="mt-1 text-xl font-semibold">
              {isLoading ? "—" : (overview?.reviewJobs.QUEUED ?? 0)}
            </p>
          </div>

          <div>
            <p className="text-sm text-muted">Processing</p>
            <p className="mt-1 text-xl font-semibold">
              {isLoading ? "—" : (overview?.reviewJobs.PROCESSING ?? 0)}
            </p>
          </div>

          <div>
            <p className="text-sm text-muted">Completed</p>
            <p className="mt-1 text-xl font-semibold">
              {isLoading ? "—" : (overview?.reviewJobs.COMPLETED ?? 0)}
            </p>
          </div>
        </div>
      </Card>
    </div>
  );
}
