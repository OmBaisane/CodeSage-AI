"use client";

import { useCallback, useEffect, useState } from "react";

import { ApiError } from "@/lib/api";
import {
  getProjectReview,
  listProjectReviewHistory,
  type ReviewDetail,
  type ReviewHistoryItem,
} from "@/lib/projects";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";

interface ReviewHistoryProps {
  projectId: string;
  refreshKey: string;
}

function getStatusVariant(
  status: string,
): "success" | "warning" | "danger" | "default" {
  switch (status) {
    case "COMPLETED":
      return "success";
    case "PARTIAL":
      return "warning";
    case "FAILED":
      return "danger";
    default:
      return "default";
  }
}

export function ReviewHistory({ projectId, refreshKey }: ReviewHistoryProps) {
  const [reviews, setReviews] = useState<ReviewHistoryItem[]>([]);
  const [selectedReview, setSelectedReview] = useState<ReviewDetail | null>(
    null,
  );

  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(0);
  const [total, setTotal] = useState(0);

  const [isLoading, setIsLoading] = useState(true);
  const [isLoadingReview, setIsLoadingReview] = useState(false);
  const [error, setError] = useState("");

  const loadHistory = useCallback(async () => {
    setIsLoading(true);
    setError("");

    try {
      const result = await listProjectReviewHistory(projectId, page, 10);

      setReviews(result.data);
      setTotalPages(result.pagination.totalPages);
      setTotal(result.pagination.total);
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : "Unable to load review history.",
      );
    } finally {
      setIsLoading(false);
    }
  }, [projectId, page]);

  useEffect(() => {
    const timeoutId = window.setTimeout(() => {
      void loadHistory();
    }, 0);

    return () => window.clearTimeout(timeoutId);
  }, [loadHistory, refreshKey]);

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
            Browse previous AI code reviews for this project.
          </p>
        </div>

        <Badge variant="primary">{total} reviews</Badge>
      </div>

      {error && (
        <div
          role="alert"
          className="mt-4 rounded-lg border border-danger/30 bg-danger/10 p-3 text-sm text-danger"
        >
          {error}
        </div>
      )}

      {isLoading ? (
        <p className="py-8 text-center text-sm text-muted">
          Loading review history...
        </p>
      ) : reviews.length === 0 ? (
        <div className="mt-5 rounded-lg border border-border p-6 text-center">
          <p className="font-semibold">No review history yet.</p>
          <p className="mt-2 text-sm text-muted">
            Completed reviews will appear here.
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
                    <Badge variant={getStatusVariant(review.status)}>
                      {review.status}
                    </Badge>

                    <span className="text-xs text-muted">
                      {review._count.findings} findings
                    </span>
                  </div>

                  <p className="mt-2 text-sm font-medium">
                    {new Date(review.createdAt).toLocaleString()}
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
              Page {page} of {totalPages}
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
              {new Date(selectedReview.createdAt).toLocaleString()}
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
