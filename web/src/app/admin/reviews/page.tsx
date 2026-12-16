"use client";

import { useCallback, useEffect, useState } from "react";
import { useAccessibleDialog } from "@/hooks/use-accessible-dialog";
import { apiRequest, ApiError } from "@/lib/api";

type JobStatus = "QUEUED" | "PROCESSING" | "COMPLETED" | "FAILED" | "CANCELLED";

interface ReviewJob {
  id: string;
  status: JobStatus;
  attempts: number;
  errorCode: string | null;
  startedAt: string | null;
  finishedAt: string | null;
  createdAt: string;
  review: {
    id: string;
    status: string;
    completedAt: string | null;
  } | null;
  snapshot: {
    id: string;
    fileCount: number;
    totalBytes: number;
    project: {
      id: string;
      name: string;
      user: {
        id: string;
        email: string;
      };
    };
  } | null;
}

interface JobsResponse {
  data: ReviewJob[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

const statuses: JobStatus[] = [
  "QUEUED",
  "PROCESSING",
  "COMPLETED",
  "FAILED",
  "CANCELLED",
];

const statusStyles: Record<JobStatus, string> = {
  QUEUED: "bg-warning/10 text-warning",
  PROCESSING: "bg-primary/10 text-primary",
  COMPLETED: "bg-success/10 text-success",
  FAILED: "bg-danger/10 text-danger",
  CANCELLED: "bg-muted/10 text-muted",
};

function errorMessage(error: unknown) {
  return error instanceof ApiError
    ? error.message
    : "Unable to load review jobs.";
}

function formatDate(date: string | null) {
  if (!date) return "—";

  return new Date(date).toLocaleString();
}

function formatBytes(bytes: number) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;

  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export default function AdminReviewsPage() {
  const [jobs, setJobs] = useState<ReviewJob[]>([]);
  const [status, setStatus] = useState("");
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");
  const [selectedJob, setSelectedJob] = useState<ReviewJob | null>(null);
  const reviewDialogRef = useAccessibleDialog(selectedJob !== null, () =>
    setSelectedJob(null),
  );

  const loadJobs = useCallback(async () => {
    setIsLoading(true);
    setError("");

    try {
      const params = new URLSearchParams({
        page: String(page),
        limit: "20",
      });

      if (status) params.set("status", status);

      const result = await apiRequest<JobsResponse>(
        `/admin/review-jobs?${params.toString()}`,
      );

      setJobs(result.data);
      setTotal(result.pagination.total);
      setTotalPages(Math.max(1, result.pagination.totalPages));
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setIsLoading(false);
    }
  }, [page, status]);

  useEffect(() => {
    let active = true;

    async function fetchJobs() {
      try {
        const params = new URLSearchParams({
          page: String(page),
          limit: "20",
        });

        if (status) params.set("status", status);

        const result = await apiRequest<JobsResponse>(
          `/admin/review-jobs?${params.toString()}`,
        );

        if (active) {
          setJobs(result.data);
          setTotal(result.pagination.total);
          setTotalPages(Math.max(1, result.pagination.totalPages));
          setError("");
        }
      } catch (err) {
        if (active) setError(errorMessage(err));
      } finally {
        if (active) setIsLoading(false);
      }
    }

    void fetchJobs();

    return () => {
      active = false;
    };
  }, [page, status]);

  return (
    <div>
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <span className="rounded-full bg-primary-subtle px-3 py-1 text-xs font-semibold text-primary">
            Administration
          </span>

          <h2 className="mt-4 text-3xl font-bold tracking-tight">
            Review Monitoring
          </h2>

          <p className="mt-2 text-sm text-muted">
            Monitor asynchronous AI code review jobs and processing failures.
          </p>
        </div>

        <button
          onClick={() => void loadJobs()}
          disabled={isLoading}
          className="rounded-lg border border-border px-4 py-2.5 text-sm font-medium hover:bg-muted/10 disabled:opacity-50"
        >
          {isLoading ? "Refreshing..." : "↻ Refresh"}
        </button>
      </div>

      <div className="mt-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
        {statuses.map((item) => (
          <button
            key={item}
            onClick={() => {
              setPage(1);
              setStatus(status === item ? "" : item);
              setIsLoading(true);
            }}
            className={`rounded-xl border p-4 text-left transition ${
              status === item
                ? "border-primary bg-primary/5"
                : "border-border bg-card hover:border-primary/40"
            }`}
          >
            <span
              className={`rounded-full px-2 py-1 text-xs font-semibold ${statusStyles[item]}`}
            >
              {item}
            </span>

            <p className="mt-3 text-xs text-muted">Filter jobs</p>
          </button>
        ))}
      </div>

      {error && (
        <div
          role="alert"
          className="mt-6 rounded-lg border border-danger/30 bg-danger/10 p-4 text-sm text-danger"
        >
          {error}
          <button
            onClick={() => void loadJobs()}
            className="ml-3 font-semibold underline"
          >
            Retry
          </button>
        </div>
      )}

      <div className="mt-8 overflow-hidden rounded-xl border border-border bg-card">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border p-5">
          <div>
            <h3 className="font-semibold">Review jobs</h3>
            <p className="mt-1 text-xs text-muted">
              {total} total jobs
              {status ? ` · Filtered by ${status}` : ""}
            </p>
          </div>

          {status && (
            <button
              onClick={() => {
                setStatus("");
                setPage(1);
                setIsLoading(true);
              }}
              className="text-xs font-medium text-primary hover:underline"
            >
              Clear filter
            </button>
          )}
        </div>

        {isLoading ? (
          <div className="p-12 text-center text-sm text-muted">
            Loading review jobs...
          </div>
        ) : jobs.length === 0 ? (
          <div className="p-12 text-center text-sm text-muted">
            No review jobs found.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-237.5 text-left text-sm">
              <thead className="border-b border-border bg-muted/5 text-xs text-muted">
                <tr>
                  <th scope="col" className="px-5 py-4">
                    Project / Owner
                  </th>
                  <th scope="col" className="px-5 py-4">
                    Status
                  </th>
                  <th scope="col" className="px-5 py-4">
                    Attempts
                  </th>
                  <th scope="col" className="px-5 py-4">
                    Files
                  </th>
                  <th scope="col" className="px-5 py-4">
                    Created
                  </th>
                  <th scope="col" className="px-5 py-4 text-right">
                    Details
                  </th>
                </tr>
              </thead>

              <tbody className="divide-y divide-border">
                {jobs.map((job) => (
                  <tr key={job.id} className="hover:bg-muted/5">
                    <td className="px-5 py-4">
                      <p className="font-medium">
                        {job.snapshot?.project.name ?? "Unknown project"}
                      </p>
                      <p className="mt-1 text-xs text-muted">
                        {job.snapshot?.project.user.email ?? "Unknown owner"}
                      </p>
                    </td>

                    <td className="px-5 py-4">
                      <span
                        className={`rounded-full px-3 py-1 text-xs font-semibold ${statusStyles[job.status]}`}
                      >
                        {job.status}
                      </span>
                    </td>

                    <td className="px-5 py-4">{job.attempts}</td>

                    <td className="px-5 py-4">
                      {job.snapshot?.fileCount ?? 0}
                    </td>

                    <td className="px-5 py-4 text-xs text-muted">
                      {formatDate(job.createdAt)}
                    </td>

                    <td className="px-5 py-4 text-right">
                      <button
                        onClick={() => setSelectedJob(job)}
                        className="rounded-lg border border-border px-3 py-2 text-xs font-medium hover:bg-primary/10 hover:text-primary"
                      >
                        View details
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        <div className="flex items-center justify-between border-t border-border p-5">
          <p className="text-xs text-muted">
            Page {page} of {totalPages}
          </p>

          <div className="flex gap-2">
            <button
              disabled={page <= 1 || isLoading}
              onClick={() => {
                setPage((value) => value - 1);
                setIsLoading(true);
              }}
              className="rounded-lg border border-border px-4 py-2 text-xs disabled:opacity-40"
            >
              Previous
            </button>

            <button
              disabled={page >= totalPages || isLoading}
              onClick={() => {
                setPage((value) => value + 1);
                setIsLoading(true);
              }}
              className="rounded-lg border border-border px-4 py-2 text-xs disabled:opacity-40"
            >
              Next
            </button>
          </div>
        </div>
      </div>

      {selectedJob && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/60 p-4"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) {
              setSelectedJob(null);
            }
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="job-details-title"
            className="my-auto max-h-[85vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-border bg-surface p-6 shadow-2xl"
            tabIndex={-1}
            ref={reviewDialogRef}
          >
            <div className="flex items-center justify-between gap-4">
              <h3 id="job-details-title" className="text-lg font-bold">
                Review job details
              </h3>

              <button
                onClick={() => setSelectedJob(null)}
                className="rounded-lg px-3 py-2 text-sm hover:bg-muted/10"
                aria-label="Close details"
              >
                ✕
              </button>
            </div>

            <div className="mt-6 space-y-4 text-sm">
              <div>
                <p className="text-xs text-muted">Job ID</p>
                <p className="mt-1 break-all font-mono text-xs">
                  {selectedJob.id}
                </p>
              </div>

              <div>
                <p className="text-xs text-muted">Status</p>
                <p className="mt-1 font-semibold">{selectedJob.status}</p>
              </div>

              <div>
                <p className="text-xs text-muted">Project</p>
                <p className="mt-1">
                  {selectedJob.snapshot?.project.name ?? "Unknown"}
                </p>
              </div>

              <div>
                <p className="text-xs text-muted">Owner</p>
                <p className="mt-1">
                  {selectedJob.snapshot?.project.user.email ?? "Unknown"}
                </p>
              </div>

              <div>
                <p className="text-xs text-muted">Attempts</p>
                <p className="mt-1">{selectedJob.attempts}</p>
              </div>

              <div>
                <p className="text-xs text-muted">Snapshot size</p>
                <p className="mt-1">
                  {formatBytes(selectedJob.snapshot?.totalBytes ?? 0)}
                </p>
              </div>

              <div>
                <p className="text-xs text-muted">Started</p>
                <p className="mt-1">{formatDate(selectedJob.startedAt)}</p>
              </div>

              <div>
                <p className="text-xs text-muted">Finished</p>
                <p className="mt-1">{formatDate(selectedJob.finishedAt)}</p>
              </div>

              {selectedJob.errorCode && (
                <div className="rounded-lg border border-danger/30 bg-danger/10 p-4">
                  <p className="text-xs font-semibold text-danger">
                    Error code
                  </p>
                  <p className="mt-2 break-all font-mono text-sm text-danger">
                    {selectedJob.errorCode}
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
