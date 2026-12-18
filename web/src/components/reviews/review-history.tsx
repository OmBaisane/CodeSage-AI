"use client";

import { useCallback, useEffect, useState } from "react";

import { ApiError } from "@/lib/api";
import {
  compareProjectReviews,
  getProjectReview,
  getProjectReviewInsights,
  listProjectReviewHistory,
  type ReviewComparison,
  type ReviewDetail,
  type ReviewHistoryItem,
  type ReviewInsights,
} from "@/lib/projects";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";

interface ReviewHistoryProps {
  projectId: string;
  refreshKey: string;
}

const severityOptions = ["CRITICAL", "HIGH", "MEDIUM", "LOW", "INFO"] as const;

function getStatusVariant(
  status: string,
): "success" | "warning" | "danger" | "default" {
  switch (status) {
    case "COMPLETED":
    case "PASSED":
      return "success";
    case "PARTIAL":
      return "warning";
    case "FAILED":
    case "CRITICAL":
    case "HIGH":
      return "danger";
    default:
      return "default";
  }
}

function formatDate(date: string) {
  return new Date(date).toLocaleString();
}

function StatCard({ label, value }: { label: string; value: string | number }) {
  return (
    <div className="rounded-lg border border-border p-4">
      <p className="text-xs text-muted">{label}</p>
      <p className="mt-2 text-2xl font-bold">{value}</p>
    </div>
  );
}

export function ReviewHistory({ projectId, refreshKey }: ReviewHistoryProps) {
  const [reviews, setReviews] = useState<ReviewHistoryItem[]>([]);
  const [selectedReview, setSelectedReview] = useState<ReviewDetail | null>(
    null,
  );
  const [insights, setInsights] = useState<ReviewInsights | null>(null);
  const [comparison, setComparison] = useState<ReviewComparison | null>(null);

  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(0);
  const [total, setTotal] = useState(0);

  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");
  const [severity, setSeverity] = useState("");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");

  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isLoadingReview, setIsLoadingReview] = useState(false);
  const [isComparing, setIsComparing] = useState(false);
  const [error, setError] = useState("");

  const loadHistory = useCallback(async () => {
    setIsLoading(true);
    setError("");

    try {
      const [result, insightResult] = await Promise.all([
        listProjectReviewHistory(projectId, page, 10, {
          search,
          status: status ? (status as "COMPLETED" | "PARTIAL") : undefined,
          severity: severity
            ? (severity as "CRITICAL" | "HIGH" | "MEDIUM" | "LOW" | "INFO")
            : undefined,
          from: from || undefined,
          to: to || undefined,
        }),
        getProjectReviewInsights(projectId),
      ]);

      setReviews(result.data);
      setTotalPages(result.pagination.totalPages);
      setTotal(result.pagination.total);
      setInsights(insightResult);
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : "Unable to load review history.",
      );
    } finally {
      setIsLoading(false);
    }
  }, [projectId, page, search, status, severity, from, to]);

  useEffect(() => {
    const timeoutId = window.setTimeout(() => {
      void loadHistory();
    }, 350);

    return () => window.clearTimeout(timeoutId);
  }, [loadHistory, refreshKey]);

  function updateFilter(setter: (value: string) => void, value: string) {
    setter(value);
    setPage(1);
    setSelectedReview(null);
    setComparison(null);
  }

  function toggleComparison(reviewId: string) {
    setSelectedIds((current) => {
      if (current.includes(reviewId)) {
        return current.filter((id) => id !== reviewId);
      }

      if (current.length >= 2) {
        return [current[1], reviewId];
      }

      return [...current, reviewId];
    });

    setComparison(null);
  }

  async function handleCompare() {
    if (selectedIds.length !== 2) return;

    setIsComparing(true);
    setError("");

    try {
      const result = await compareProjectReviews(projectId, selectedIds);
      setComparison(result);
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : "Unable to compare selected reviews.",
      );
    } finally {
      setIsComparing(false);
    }
  }

  async function handleSelectReview(reviewId: string) {
    setIsLoadingReview(true);
    setError("");

    try {
      const result = await getProjectReview(projectId, reviewId);
      setSelectedReview(result);
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : "Unable to load review details.",
      );
    } finally {
      setIsLoadingReview(false);
    }
  }

  return (
    <Card className="mt-6 min-w-0" padding="lg">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold">Review History</h2>
          <p className="mt-1 text-sm text-muted">
            Search, analyze and compare previous AI code reviews.
          </p>
        </div>
        <Badge variant="primary">{total} reviews</Badge>
      </div>

      {insights && (
        <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
          <StatCard label="Total reviews" value={insights.totalReviews} />
          <StatCard label="Completed" value={insights.completedReviews} />
          <StatCard label="Partial" value={insights.partialReviews} />
          <StatCard label="Total findings" value={insights.totalFindings} />
          <StatCard
            label="Average findings"
            value={insights.averageFindingsPerReview}
          />
        </div>
      )}

      {insights && (
        <div className="mt-4 rounded-lg border border-border p-4">
          <h3 className="text-sm font-semibold">Severity breakdown</h3>
          <div className="mt-3 flex flex-wrap gap-2">
            {severityOptions.map((item) => (
              <Badge key={item} variant={getStatusVariant(item)}>
                {item}: {insights.severityBreakdown[item]}
              </Badge>
            ))}
          </div>
        </div>
      )}

      <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
        <input
          aria-label="Search reviews"
          placeholder="Search reviews..."
          value={search}
          onChange={(event) => updateFilter(setSearch, event.target.value)}
          className="min-w-0 rounded-lg border border-border bg-background px-3 py-2 text-sm"
        />

        <select
          aria-label="Filter by status"
          value={status}
          onChange={(event) => updateFilter(setStatus, event.target.value)}
          className="rounded-lg border border-border bg-background px-3 py-2 text-sm"
        >
          <option value="">All statuses</option>
          <option value="COMPLETED">Completed</option>
          <option value="PARTIAL">Partial</option>
        </select>

        <select
          aria-label="Filter by severity"
          value={severity}
          onChange={(event) => updateFilter(setSeverity, event.target.value)}
          className="rounded-lg border border-border bg-background px-3 py-2 text-sm"
        >
          <option value="">All severities</option>
          {severityOptions.map((item) => (
            <option key={item} value={item}>
              {item}
            </option>
          ))}
        </select>

        <input
          aria-label="Filter from date"
          type="date"
          value={from}
          onChange={(event) => updateFilter(setFrom, event.target.value)}
          className="min-w-0 rounded-lg border border-border bg-background px-3 py-2 text-sm"
        />

        <input
          aria-label="Filter to date"
          type="date"
          value={to}
          min={from || undefined}
          onChange={(event) => updateFilter(setTo, event.target.value)}
          className="min-w-0 rounded-lg border border-border bg-background px-3 py-2 text-sm"
        />
      </div>

      <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
        <p className="text-xs text-muted">
          Select two reviews to compare their results.
        </p>
        <div className="flex gap-2">
          <Button
            size="sm"
            variant="outline"
            disabled={!search && !status && !severity && !from && !to}
            onClick={() => {
              setSearch("");
              setStatus("");
              setSeverity("");
              setFrom("");
              setTo("");
              setPage(1);
              setSelectedIds([]);
              setComparison(null);
              setSelectedReview(null);
            }}
          >
            Clear filters
          </Button>
          <Button
            size="sm"
            disabled={selectedIds.length !== 2 || isComparing}
            onClick={() => void handleCompare()}
          >
            {isComparing ? "Comparing..." : `Compare (${selectedIds.length}/2)`}
          </Button>
        </div>
      </div>

      {error && (
        <div
          role="alert"
          className="mt-4 rounded-lg border border-danger/30 bg-danger/10 p-3 text-sm text-danger"
        >
          {error}
        </div>
      )}

      {comparison && (
        <div className="mt-5 rounded-lg border border-primary/30 p-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h3 className="font-semibold">Review Comparison</h3>
            <Button
              size="sm"
              variant="outline"
              onClick={() => setComparison(null)}
            >
              Close comparison
            </Button>
          </div>

          <div className="mt-4 grid gap-4 md:grid-cols-2">
            {[comparison.previous, comparison.current].map((review, index) => (
              <div key={review.id} className="rounded-lg bg-surface p-4">
                <p className="text-xs font-semibold text-muted">
                  {index === 0 ? "PREVIOUS REVIEW" : "CURRENT REVIEW"}
                </p>
                <div className="mt-2">
                  <Badge variant={getStatusVariant(review.status)}>
                    {review.status}
                  </Badge>
                </div>
                <p className="mt-2 text-sm">{formatDate(review.createdAt)}</p>
                <p className="mt-2 text-sm text-muted">
                  {review.findingCount} findings
                </p>
                <p className="mt-2 text-sm text-muted">{review.summary}</p>
                <div className="mt-3 flex flex-wrap gap-2">
                  {severityOptions.map((item) => (
                    <Badge key={item} variant={getStatusVariant(item)}>
                      {item}: {review.severityBreakdown[item]}
                    </Badge>
                  ))}
                </div>
              </div>
            ))}
          </div>

          <div className="mt-4 rounded-lg border border-border p-4">
            <h4 className="font-semibold">Changes between reviews</h4>
            <p className="mt-2 text-sm">
              Finding count:{" "}
              <strong>
                {comparison.difference.findingCount > 0 ? "+" : ""}
                {comparison.difference.findingCount}
              </strong>
            </p>
            <div className="mt-3 flex flex-wrap gap-2">
              {severityOptions.map((item) => {
                const difference =
                  comparison.difference.severityBreakdown[item];
                return (
                  <Badge key={item} variant={getStatusVariant(item)}>
                    {item}: {difference > 0 ? "+" : ""}
                    {difference}
                  </Badge>
                );
              })}
            </div>
          </div>

          <div className="mt-4">
            <h4 className="font-semibold">Validation comparison</h4>
            <div className="mt-3 space-y-2">
              {comparison.current.validationResults.map((validation) => (
                <div
                  key={validation.checkName}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-border p-3"
                >
                  <span className="text-sm">
                    {validation.checkName.replaceAll("_", " ")}
                  </span>
                  <Badge variant={getStatusVariant(validation.status)}>
                    {validation.status}
                  </Badge>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {isLoading ? (
        <p className="py-8 text-center text-sm text-muted">
          Loading review history...
        </p>
      ) : reviews.length === 0 ? (
        <div className="mt-5 rounded-lg border border-border p-6 text-center">
          <p className="font-semibold">No matching reviews found.</p>
          <p className="mt-2 text-sm text-muted">
            Try changing your search or filters.
          </p>
        </div>
      ) : (
        <>
          <div className="mt-5 space-y-3">
            {reviews.map((review) => (
              <div
                key={review.id}
                className="flex flex-wrap items-center justify-between gap-4 rounded-lg border border-border p-4"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <input
                      type="checkbox"
                      aria-label={`Select review ${review.id} for comparison`}
                      checked={selectedIds.includes(review.id)}
                      onChange={() => toggleComparison(review.id)}
                      className="h-4 w-4"
                    />
                    <Badge variant={getStatusVariant(review.status)}>
                      {review.status}
                    </Badge>
                    <span className="text-xs text-muted">
                      {review._count.findings} findings
                    </span>
                  </div>

                  <p className="mt-2 text-sm font-medium">
                    {formatDate(review.createdAt)}
                  </p>
                  <p className="mt-1 line-clamp-2 text-sm text-muted">
                    {review.summary}
                  </p>
                  <p className="mt-1 text-xs text-muted">
                    Model: {review.model}
                  </p>
                </div>

                <Button
                  size="sm"
                  variant="outline"
                  disabled={isLoadingReview}
                  onClick={() => void handleSelectReview(review.id)}
                >
                  View details
                </Button>
              </div>
            ))}
          </div>

          <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-border pt-4">
            <p className="text-sm text-muted">
              Page {page} of {Math.max(totalPages, 1)}
            </p>
            <div className="flex gap-2">
              <Button
                size="sm"
                variant="outline"
                disabled={page <= 1}
                onClick={() => {
                  setPage((current) => current - 1);
                  setSelectedReview(null);
                }}
              >
                Previous
              </Button>
              <Button
                size="sm"
                variant="outline"
                disabled={page >= totalPages}
                onClick={() => {
                  setPage((current) => current + 1);
                  setSelectedReview(null);
                }}
              >
                Next
              </Button>
            </div>
          </div>
        </>
      )}

      {selectedReview && (
        <div className="mt-6 border-t border-border pt-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h3 className="text-lg font-bold">Previous Review Details</h3>
            <Button
              size="sm"
              variant="outline"
              onClick={() => setSelectedReview(null)}
            >
              Close details
            </Button>
          </div>

          <div className="mt-4 flex flex-wrap items-center gap-2">
            <Badge variant={getStatusVariant(selectedReview.status)}>
              {selectedReview.status}
            </Badge>
            <span className="text-xs text-muted">
              {formatDate(selectedReview.createdAt)}
            </span>
          </div>

          <div className="mt-4">
            <h4 className="font-semibold">Summary</h4>
            <p className="mt-2 whitespace-pre-wrap text-sm leading-7 text-muted">
              {selectedReview.summary}
            </p>
            <p className="mt-2 text-xs text-muted">
              Model: {selectedReview.model}
            </p>
          </div>

          <div className="mt-6">
            <h4 className="font-semibold">
              Findings ({selectedReview.findings.length})
            </h4>

            {selectedReview.findings.length === 0 ? (
              <p className="mt-3 rounded-lg bg-success/5 p-4 text-sm text-success">
                No issues were found in this review.
              </p>
            ) : (
              <div className="mt-3 space-y-3">
                {selectedReview.findings.map((finding) => (
                  <article
                    key={finding.id}
                    className="rounded-lg border border-border p-4"
                  >
                    <div className="flex flex-wrap gap-2">
                      <Badge
                        variant={getStatusVariant(
                          finding.severity === "CRITICAL" ||
                            finding.severity === "HIGH"
                            ? "FAILED"
                            : "PARTIAL",
                        )}
                      >
                        {finding.severity}
                      </Badge>
                      <Badge variant="default">{finding.category}</Badge>
                    </div>

                    <h5 className="mt-3 font-semibold">{finding.title}</h5>
                    <p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-muted">
                      {finding.description}
                    </p>

                    <div className="mt-3 rounded-lg bg-surface p-3">
                      <p className="break-all font-mono text-xs">
                        {finding.filePath}
                      </p>
                      <p className="mt-1 text-xs text-muted">
                        Lines: {finding.startLine ?? "N/A"}
                        {finding.endLine !== null &&
                        finding.endLine !== finding.startLine
                          ? `–${finding.endLine}`
                          : ""}
                      </p>
                    </div>

                    {finding.evidence && (
                      <pre className="mt-3 overflow-x-auto whitespace-pre-wrap wrap-break-words rounded-lg bg-surface p-3 font-mono text-xs">
                        {finding.evidence}
                      </pre>
                    )}

                    {finding.suggestion && (
                      <div className="mt-3">
                        <p className="text-xs font-semibold text-muted">
                          SUGGESTED IMPROVEMENT
                        </p>
                        <p className="mt-1 whitespace-pre-wrap text-sm">
                          {finding.suggestion}
                        </p>
                      </div>
                    )}
                  </article>
                ))}
              </div>
            )}
          </div>

          <div className="mt-6">
            <h4 className="font-semibold">Validation Results</h4>
            <div className="mt-3 space-y-2">
              {selectedReview.validationResults.map((validation) => (
                <div
                  key={validation.id ?? validation.checkName}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-border p-3"
                >
                  <div>
                    <p className="text-sm font-medium">
                      {validation.checkName.replaceAll("_", " ")}
                    </p>
                    <p className="mt-1 text-xs text-muted">
                      {validation.message}
                    </p>
                  </div>
                  <Badge
                    variant={
                      validation.status === "PASSED" ? "success" : "danger"
                    }
                  >
                    {validation.status}
                  </Badge>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </Card>
  );
}
