"use client";

import type { ReviewFinding } from "@/lib/projects";
import { Badge } from "@/components/ui/badge";
import {
  calculateReviewScore,
  getSeverityCounts,
  getCategoryCounts,
  getReviewScoreLabel,
} from "./review-utils";

interface ReviewOverviewProps {
  findings: ReviewFinding[];
}

export function ReviewOverview({ findings }: ReviewOverviewProps) {
  const score = calculateReviewScore(findings);
  const severityCounts = getSeverityCounts(findings);
  const categoryCounts = getCategoryCounts(findings);

  return (
    <section aria-label="Review intelligence" className="space-y-4">
      <div className="grid gap-4 lg:grid-cols-[0.8fr_1.2fr]">
        <div className="rounded-xl border border-border bg-surface p-5">
          <p className="text-sm font-medium text-muted">
            Estimated review score
          </p>

          <div className="mt-3 flex items-end gap-2">
            <span className="text-5xl font-bold tracking-tight">{score}</span>
            <span className="mb-1 text-sm text-muted">/ 100</span>
          </div>

          <Badge
            variant={
              score >= 75 ? "success" : score >= 50 ? "warning" : "danger"
            }
          >
            {getReviewScoreLabel(score)}
          </Badge>

          <p className="mt-4 text-xs leading-5 text-muted">
            Heuristic estimate based on finding severity. This is not an
            absolute measurement of code quality.
          </p>
        </div>

        <div className="rounded-xl border border-border p-5">
          <div className="flex items-center justify-between gap-3">
            <h4 className="font-semibold">Severity breakdown</h4>
            <span className="text-xs text-muted">
              {findings.length} total findings
            </span>
          </div>

          <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3">
            {severityCounts.map(({ severity, count }) => (
              <div key={severity} className="rounded-lg bg-surface p-3">
                <p className="text-xs text-muted">{severity}</p>
                <p className="mt-1 text-2xl font-bold">{count}</p>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="rounded-xl border border-border p-5">
        <h4 className="font-semibold">Analysis by category</h4>

        <div className="mt-4 space-y-4">
          {categoryCounts.map(({ category, count }) => {
            const percentage = findings.length
              ? (count / findings.length) * 100
              : 0;

            return (
              <div key={category}>
                <div className="mb-2 flex items-center justify-between gap-3">
                  <span className="text-sm font-medium">
                    {category.replaceAll("_", " ")}
                  </span>
                  <span className="text-sm text-muted">{count}</span>
                </div>

                <div
                  className="h-2 overflow-hidden rounded-full bg-surface"
                  role="progressbar"
                  aria-label={`${category} findings`}
                  aria-valuenow={count}
                  aria-valuemin={0}
                  aria-valuemax={findings.length || 1}
                >
                  <div
                    className="h-full rounded-full bg-primary transition-all"
                    style={{ width: `${percentage}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
