"use client";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { ReviewOverview } from "./results/review-overview";
import { FixAssistant } from "./fix-assistant";
import type {
  FindingSeverity,
  ProjectFileContent,
  ReviewJobResponse,
} from "@/lib/projects";

interface ReviewPanelProps {
  projectId: string;
  unsavedFilePaths: string[];
  onFileApplied: (file: ProjectFileContent) => void;
  fileCount: number;
  reviewJob: ReviewJobResponse | null;
  isStartingReview: boolean;
  onStartReview: () => void;
}

function getJobBadgeVariant(
  status: ReviewJobResponse["status"],
): "default" | "success" | "warning" | "danger" | "info" {
  switch (status) {
    case "COMPLETED":
      return "success";
    case "PROCESSING":
      return "info";
    case "QUEUED":
      return "warning";
    case "FAILED":
      return "danger";
    default:
      return "default";
  }
}

function getSeverityVariant(
  severity: FindingSeverity,
): "default" | "danger" | "warning" | "info" | "success" {
  switch (severity) {
    case "CRITICAL":
    case "HIGH":
      return "danger";
    case "MEDIUM":
      return "warning";
    case "LOW":
      return "info";
    default:
      return "default";
  }
}

export function ReviewPanel({
  projectId,
  unsavedFilePaths,
  onFileApplied,
  fileCount,
  reviewJob,
  isStartingReview,
  onStartReview,
}: ReviewPanelProps) {
  const isProcessing =
    isStartingReview ||
    reviewJob?.status === "QUEUED" ||
    reviewJob?.status === "PROCESSING";

  return (
    <Card className="mt-6 min-w-0 max-w-full" padding="lg">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="min-w-0">
          <Badge variant="primary">AI Code Review</Badge>

          <h2 className="mt-3 text-xl font-bold">Analyze your project</h2>

          <p className="mt-1 text-sm text-muted">
            Find potential bugs, security issues, reliability problems and code
            improvements.
          </p>

          <p className="mt-2 text-xs text-muted">
            {fileCount} source files will be analyzed.
          </p>
        </div>

        <Button
          size="lg"
          onClick={onStartReview}
          disabled={fileCount === 0 || isProcessing}
        >
          {isStartingReview
            ? "Starting review..."
            : isProcessing
              ? "Review processing..."
              : "Run AI Review"}
        </Button>
      </div>

      {fileCount === 0 && (
        <p className="mt-4 text-sm text-muted">
          Add source files before starting a review.
        </p>
      )}

      {isStartingReview && !reviewJob && (
        <div
          role="status"
          className="mt-5 flex items-center gap-3 rounded-lg bg-primary/5 p-4"
        >
          <span className="size-5 animate-spin rounded-full border-2 border-primary/30 border-t-primary" />
          <div>
            <p className="text-sm font-semibold text-primary">
              Starting AI review...
            </p>
            <p className="mt-1 text-xs text-muted">
              Preparing your project for analysis.
            </p>
          </div>
        </div>
      )}

      {reviewJob && (
        <div className="mt-6 min-w-0 border-t border-border pt-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="min-w-0">
              <h3 className="font-semibold">Review job</h3>

              <p className="mt-1 break-all text-xs text-muted">
                Job ID: {reviewJob.id}
              </p>
            </div>

            <Badge variant={getJobBadgeVariant(reviewJob.status)}>
              {reviewJob.status}
            </Badge>
          </div>

          <div className="mt-4 grid min-w-0 gap-3 sm:grid-cols-3">
            <div className="rounded-lg bg-surface p-3">
              <p className="text-xs text-muted">Attempts</p>
              <p className="mt-1 text-lg font-semibold">{reviewJob.attempts}</p>
            </div>

            <div className="rounded-lg bg-surface p-3">
              <p className="text-xs text-muted">Started</p>
              <p className="mt-1 text-sm font-medium">
                {reviewJob.startedAt
                  ? new Date(reviewJob.startedAt).toLocaleString()
                  : "Waiting"}
              </p>
            </div>

            <div className="rounded-lg bg-surface p-3">
              <p className="text-xs text-muted">Finished</p>
              <p className="mt-1 text-sm font-medium">
                {reviewJob.finishedAt
                  ? new Date(reviewJob.finishedAt).toLocaleString()
                  : "In progress"}
              </p>
            </div>
          </div>

          {reviewJob.status === "QUEUED" && (
            <p className="mt-4 text-sm text-muted">
              Your review is queued and waiting for a worker.
            </p>
          )}

          {reviewJob.status === "QUEUED" && (
            <div
              role="status"
              className="mt-4 flex items-center gap-3 rounded-lg bg-primary/5 p-4"
            >
              <span className="size-5 animate-spin rounded-full border-2 border-primary/30 border-t-primary" />
              <p className="text-sm font-medium text-primary">
                Review is waiting for a worker...
              </p>
            </div>
          )}
          {reviewJob.status === "PROCESSING" && (
            <div role="status" className="mt-4 rounded-lg bg-primary/5 p-4">
              <div className="flex items-center gap-3">
                <span className="size-5 shrink-0 animate-spin rounded-full border-2 border-primary/30 border-t-primary" />
                <p className="text-sm font-medium text-primary">
                  AI is analyzing your source files...
                </p>
              </div>
              <p className="mt-1 text-xs text-muted">
                This page automatically refreshes the review status.
              </p>
            </div>
          )}

          {reviewJob.status === "FAILED" && (
            <div className="mt-4 rounded-lg border border-danger/30 bg-danger/10 p-4">
              <p className="text-sm font-semibold text-danger">
                Review failed.
              </p>
              <p className="mt-1 text-sm text-muted">
                Error code: {reviewJob.errorCode ?? "UNKNOWN"}
              </p>
            </div>
          )}

          {reviewJob.status === "CANCELLED" && (
            <p className="mt-4 text-sm text-muted">
              This review was cancelled.
            </p>
          )}

          {reviewJob.review && (
            <div className="mt-6 min-w-0 space-y-6 border-t border-border pt-6">
              {/* SUMMARY */}
              <div>
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <h3 className="text-lg font-bold">Review summary</h3>

                  <Badge
                    variant={
                      reviewJob.review.status === "COMPLETED"
                        ? "success"
                        : "warning"
                    }
                  >
                    {reviewJob.review.status}
                  </Badge>
                </div>

                <p className="mt-3 whitespace-pre-wrap text-sm leading-7 text-muted">
                  {reviewJob.review.summary}
                </p>

                <p className="mt-3 text-xs text-muted">
                  Model: {reviewJob.review.model}
                </p>
              </div>
              {/* REVIEW INTELLIGENCE */}
              <ReviewOverview findings={reviewJob.review.findings} />

              {/* VALIDATION */}
              <div>
                <h3 className="text-lg font-bold">Deterministic validation</h3>

                <p className="mt-1 text-sm text-muted">
                  Independent checks performed on the snapshot and AI-generated
                  finding references.
                </p>

                <div className="mt-4 space-y-3">
                  {reviewJob.review.validationResults.map((validation) => (
                    <div
                      key={validation.id ?? validation.checkName}
                      className="flex flex-wrap items-start justify-between gap-3 rounded-lg border border-border p-4"
                    >
                      <div className="min-w-0">
                        <p className="text-sm font-semibold">
                          {validation.checkName.replaceAll("_", " ")}
                        </p>
                        <p className="mt-1 text-sm text-muted">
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

              {/* FINDINGS */}
              <div>
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <h3 className="text-lg font-bold">Findings</h3>
                  <Badge variant="default">
                    {reviewJob.review.findings.length} findings
                  </Badge>
                </div>

                {reviewJob.review.findings.length === 0 ? (
                  <div className="mt-4 rounded-lg border border-success/30 bg-success/5 p-5">
                    <p className="font-semibold text-success">
                      No issues found.
                    </p>
                    <p className="mt-1 text-sm text-muted">
                      The AI review did not identify any findings in this
                      snapshot.
                    </p>
                  </div>
                ) : (
                  <div className="mt-4 space-y-4">
                    {reviewJob.review.findings.map((finding) => (
                      <article
                        key={finding.id}
                        className="min-w-0 rounded-xl border border-border p-4"
                      >
                        <div className="flex flex-wrap items-center gap-2">
                          <Badge variant={getSeverityVariant(finding.severity)}>
                            {finding.severity}
                          </Badge>

                          <Badge variant="default">{finding.category}</Badge>
                        </div>

                        <h4 className="mt-3 font-semibold">{finding.title}</h4>

                        <p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-muted">
                          {finding.description}
                        </p>

                        <div className="mt-4 rounded-lg bg-surface p-3">
                          <p className="break-all font-mono text-xs font-semibold">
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
                          <div className="mt-4 min-w-0">
                            <p className="text-xs font-semibold uppercase tracking-wide text-muted">
                              Evidence
                            </p>

                            <pre className="mt-2 max-w-full overflow-x-auto whitespace-pre-wrap wrap-break-words rounded-lg bg-surface p-3 font-mono text-xs leading-6">
                              {finding.evidence}
                            </pre>
                          </div>
                        )}

                        {finding.suggestion && (
                          <div className="mt-4">
                            <p className="text-xs font-semibold uppercase tracking-wide text-muted">
                              Suggested improvement
                            </p>

                            <p className="mt-2 whitespace-pre-wrap text-sm leading-6">
                              {finding.suggestion}
                            </p>
                          </div>
                        )}
                        <FixAssistant
                          projectId={projectId}
                          reviewId={reviewJob.review!.id}
                          findingId={finding.id}
                          hasUnsavedChanges={unsavedFilePaths.includes(
                            finding.filePath,
                          )}
                          onApplied={onFileApplied}
                        />
                      </article>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      )}
    </Card>
  );
}
