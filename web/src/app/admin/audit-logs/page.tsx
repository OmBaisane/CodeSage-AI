"use client";

import { useCallback, useEffect, useState } from "react";
import { useAccessibleDialog } from "@/hooks/use-accessible-dialog";
import { apiRequest, ApiError } from "@/lib/api";

interface AuditLog {
  id: string;
  action: string;
  metadata: unknown;
  createdAt: string;
  actor: {
    id: string;
    email: string;
  };
  targetUser: {
    id: string;
    email: string;
  } | null;
}

interface AuditLogsResponse {
  data: AuditLog[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

const knownActions = ["USER_SUSPENDED", "USER_ACTIVATED", "USER_ROLE_CHANGED"];

function getErrorMessage(error: unknown) {
  return error instanceof ApiError
    ? error.message
    : "Unable to load audit logs.";
}

function formatAction(action: string) {
  return action
    .split("_")
    .map((word) => word.charAt(0) + word.slice(1).toLowerCase())
    .join(" ");
}

export default function AdminAuditLogsPage() {
  const [logs, setLogs] = useState<AuditLog[]>([]);
  const [action, setAction] = useState("");
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");
  const [selectedLog, setSelectedLog] = useState<AuditLog | null>(null);
  const auditDialogRef = useAccessibleDialog(selectedLog !== null, () =>
    setSelectedLog(null),
  );

  const loadLogs = useCallback(async () => {
    setIsLoading(true);
    setError("");

    try {
      const params = new URLSearchParams({
        page: String(page),
        limit: "20",
      });

      if (action) params.set("action", action);

      const result = await apiRequest<AuditLogsResponse>(
        `/admin/audit-logs?${params.toString()}`,
      );

      setLogs(result.data);
      setTotal(result.pagination.total);
      setTotalPages(Math.max(1, result.pagination.totalPages));
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setIsLoading(false);
    }
  }, [page, action]);

  useEffect(() => {
    let active = true;

    async function fetchLogs() {
      try {
        const params = new URLSearchParams({
          page: String(page),
          limit: "20",
        });

        if (action) params.set("action", action);

        const result = await apiRequest<AuditLogsResponse>(
          `/admin/audit-logs?${params.toString()}`,
        );

        if (active) {
          setLogs(result.data);
          setTotal(result.pagination.total);
          setTotalPages(Math.max(1, result.pagination.totalPages));
          setError("");
        }
      } catch (err) {
        if (active) setError(getErrorMessage(err));
      } finally {
        if (active) setIsLoading(false);
      }
    }

    void fetchLogs();

    return () => {
      active = false;
    };
  }, [page, action]);

  return (
    <div>
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <span className="rounded-full bg-primary-subtle px-3 py-1 text-xs font-semibold text-primary">
            Administration
          </span>

          <h2 className="mt-4 text-3xl font-bold tracking-tight">Audit Logs</h2>

          <p className="mt-2 text-sm text-muted">
            Track administrative actions and account changes across the
            platform.
          </p>
        </div>

        <button
          onClick={() => void loadLogs()}
          disabled={isLoading}
          className="rounded-lg border border-border px-4 py-2.5 text-sm font-medium hover:bg-muted/10 disabled:opacity-50"
        >
          {isLoading ? "Refreshing..." : "↻ Refresh"}
        </button>
      </div>

      <div className="mt-8 grid gap-4 sm:grid-cols-2">
        <div className="rounded-xl border border-border bg-card p-5">
          <p className="text-sm text-muted">Total audit events</p>
          <p className="mt-2 text-3xl font-bold">
            {isLoading ? "—" : total.toLocaleString()}
          </p>
        </div>

        <div className="rounded-xl border border-border bg-card p-5">
          <p className="text-sm text-muted">Current filter</p>
          <p className="mt-2 text-lg font-semibold">
            {action ? formatAction(action) : "All actions"}
          </p>
        </div>
      </div>

      <div className="mt-8 flex flex-col gap-3 sm:flex-row">
        <select
          aria-label="Filter audit logs by action"
          value={action}
          onChange={(event) => {
            setAction(event.target.value);
            setPage(1);
            setIsLoading(true);
          }}
          className="min-h-11 flex-1 rounded-lg border border-border bg-card px-4 text-sm outline-none focus:border-primary"
        >
          <option value="">All actions</option>

          {knownActions.map((item) => (
            <option key={item} value={item}>
              {formatAction(item)}
            </option>
          ))}
        </select>

        {action && (
          <button
            onClick={() => {
              setAction("");
              setPage(1);
              setIsLoading(true);
            }}
            className="rounded-lg border border-border px-5 py-2 text-sm hover:bg-muted/10"
          >
            Clear filter
          </button>
        )}
      </div>

      {error && (
        <div
          role="alert"
          className="mt-6 rounded-lg border border-danger/30 bg-danger/10 p-4 text-sm text-danger"
        >
          {error}

          <button
            onClick={() => void loadLogs()}
            className="ml-3 font-semibold underline"
          >
            Retry
          </button>
        </div>
      )}

      <div className="mt-6 overflow-hidden rounded-xl border border-border bg-card">
        <div className="border-b border-border p-5">
          <h3 className="font-semibold">Activity history</h3>
          <p className="mt-1 text-xs text-muted">
            Latest administrative events, newest first.
          </p>
        </div>

        {isLoading ? (
          <div className="p-12 text-center text-sm text-muted">
            Loading audit logs...
          </div>
        ) : logs.length === 0 ? (
          <div className="p-12 text-center text-sm text-muted">
            No audit events found.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-212.5 text-left text-sm">
              <thead className="border-b border-border bg-muted/5 text-xs text-muted">
                <tr>
                  <th scope="col" className="px-5 py-4">
                    Action
                  </th>
                  <th scope="col" className="px-5 py-4">
                    Administrator
                  </th>
                  <th scope="col" className="px-5 py-4">
                    Target user
                  </th>
                  <th scope="col" className="px-5 py-4">
                    Date
                  </th>
                  <th scope="col" className="px-5 py-4 text-right">
                    Details
                  </th>
                </tr>
              </thead>

              <tbody className="divide-y divide-border">
                {logs.map((log) => (
                  <tr key={log.id} className="hover:bg-muted/5">
                    <td className="px-5 py-4">
                      <span className="rounded-full bg-primary/10 px-3 py-1 text-xs font-semibold text-primary">
                        {formatAction(log.action)}
                      </span>
                    </td>

                    <td className="px-5 py-4">{log.actor.email}</td>

                    <td className="px-5 py-4">
                      {log.targetUser?.email ?? "—"}
                    </td>

                    <td className="px-5 py-4 text-xs text-muted">
                      {new Date(log.createdAt).toLocaleString()}
                    </td>

                    <td className="px-5 py-4 text-right">
                      <button
                        onClick={() => setSelectedLog(log)}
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

      {selectedLog && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/60 p-4"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) {
              setSelectedLog(null);
            }
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="audit-details-title"
            className="my-auto max-h-[85vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-border bg-surface p-6 shadow-2xl"
            tabIndex={-1}
            ref={auditDialogRef}
          >
            <div className="flex items-center justify-between gap-4">
              <h3 id="audit-details-title" className="text-lg font-bold">
                Audit event details
              </h3>

              <button
                onClick={() => setSelectedLog(null)}
                className="rounded-lg px-3 py-2 text-sm hover:bg-muted/10"
                aria-label="Close details"
              >
                ✕
              </button>
            </div>

            <div className="mt-6 space-y-4 text-sm">
              <div>
                <p className="text-xs text-muted">Event ID</p>
                <p className="mt-1 break-all font-mono text-xs">
                  {selectedLog.id}
                </p>
              </div>

              <div>
                <p className="text-xs text-muted">Action</p>
                <p className="mt-1 font-semibold">{selectedLog.action}</p>
              </div>

              <div>
                <p className="text-xs text-muted">Administrator</p>
                <p className="mt-1">{selectedLog.actor.email}</p>
              </div>

              <div>
                <p className="text-xs text-muted">Target user</p>
                <p className="mt-1">{selectedLog.targetUser?.email ?? "—"}</p>
              </div>

              <div>
                <p className="text-xs text-muted">Timestamp</p>
                <p className="mt-1">
                  {new Date(selectedLog.createdAt).toLocaleString()}
                </p>
              </div>

              <div>
                <p className="text-xs text-muted">Metadata</p>

                <pre className="mt-2 overflow-x-auto rounded-lg border border-border bg-background p-4 text-xs leading-6">
                  {JSON.stringify(selectedLog.metadata, null, 2)}
                </pre>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
