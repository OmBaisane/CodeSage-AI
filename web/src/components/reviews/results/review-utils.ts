import type { ReviewFinding, FindingSeverity } from "@/lib/projects";

export const SEVERITIES: FindingSeverity[] = [
  "CRITICAL",
  "HIGH",
  "MEDIUM",
  "LOW",
  "INFO",
];

const SEVERITY_PENALTIES: Record<FindingSeverity, number> = {
  CRITICAL: 25,
  HIGH: 15,
  MEDIUM: 7,
  LOW: 2,
  INFO: 0,
};

export function calculateReviewScore(findings: ReviewFinding[]) {
  const penalty = findings.reduce(
    (total, finding) => total + SEVERITY_PENALTIES[finding.severity],
    0,
  );

  return Math.max(0, 100 - penalty);
}

export function getSeverityCounts(findings: ReviewFinding[]) {
  return SEVERITIES.map((severity) => ({
    severity,
    count: findings.filter((finding) => finding.severity === severity).length,
  }));
}

export function getCategoryCounts(findings: ReviewFinding[]) {
  const categories = [
    "CORRECTNESS",
    "SECURITY",
    "RELIABILITY",
    "MAINTAINABILITY",
    "PERFORMANCE",
  ] as const;

  return categories.map((category) => ({
    category,
    count: findings.filter((finding) => finding.category === category).length,
  }));
}

export function getReviewScoreLabel(score: number) {
  if (score >= 90) return "Excellent";
  if (score >= 75) return "Good";
  if (score >= 60) return "Needs improvement";
  if (score >= 40) return "Poor";
  return "Critical issues";
}
