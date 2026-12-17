import { describe, expect, it } from "vitest";
import type { ReviewFinding } from "@/lib/projects";
import {
  calculateReviewScore,
  getSeverityCounts,
  getCategoryCounts,
  getReviewScoreLabel,
} from "./review-utils";

function createFinding(
  severity: ReviewFinding["severity"],
  category: ReviewFinding["category"] = "CORRECTNESS",
): ReviewFinding {
  return {
    id: `finding-${severity}-${category}`,
    category,
    severity,
    title: "Test finding",
    description: "Test description",
    filePath: "src/example.ts",
    startLine: 1,
    endLine: 2,
    evidence: null,
    suggestion: null,
  };
}

describe("Review utilities", () => {
  describe("calculateReviewScore", () => {
    it("returns 100 when there are no findings", () => {
      expect(calculateReviewScore([])).toBe(100);
    });

    it("applies severity-based penalties", () => {
      const findings = [
        createFinding("CRITICAL"),
        createFinding("HIGH"),
        createFinding("MEDIUM"),
        createFinding("LOW"),
        createFinding("INFO"),
      ];

      expect(calculateReviewScore(findings)).toBe(51);
    });

    it("never returns a negative score", () => {
      const findings = Array.from({ length: 10 }, () =>
        createFinding("CRITICAL"),
      );

      expect(calculateReviewScore(findings)).toBe(0);
    });

    it("handles repeated findings independently", () => {
      expect(
        calculateReviewScore([createFinding("HIGH"), createFinding("HIGH")]),
      ).toBe(70);
    });
  });

  describe("getSeverityCounts", () => {
    it("returns zero counts for empty findings", () => {
      expect(getSeverityCounts([])).toEqual([
        { severity: "CRITICAL", count: 0 },
        { severity: "HIGH", count: 0 },
        { severity: "MEDIUM", count: 0 },
        { severity: "LOW", count: 0 },
        { severity: "INFO", count: 0 },
      ]);
    });

    it("counts each severity correctly", () => {
      const findings = [
        createFinding("CRITICAL"),
        createFinding("HIGH"),
        createFinding("HIGH"),
        createFinding("LOW"),
      ];

      expect(getSeverityCounts(findings)).toEqual([
        { severity: "CRITICAL", count: 1 },
        { severity: "HIGH", count: 2 },
        { severity: "MEDIUM", count: 0 },
        { severity: "LOW", count: 1 },
        { severity: "INFO", count: 0 },
      ]);
    });
  });

  describe("getCategoryCounts", () => {
    it("counts findings by category", () => {
      const findings = [
        createFinding("HIGH", "SECURITY"),
        createFinding("MEDIUM", "SECURITY"),
        createFinding("LOW", "PERFORMANCE"),
        createFinding("INFO", "MAINTAINABILITY"),
      ];

      expect(getCategoryCounts(findings)).toEqual([
        { category: "CORRECTNESS", count: 0 },
        { category: "SECURITY", count: 2 },
        { category: "RELIABILITY", count: 0 },
        { category: "MAINTAINABILITY", count: 1 },
        { category: "PERFORMANCE", count: 1 },
      ]);
    });
  });

  describe("getReviewScoreLabel", () => {
    it.each([
      [100, "Excellent"],
      [90, "Excellent"],
      [75, "Good"],
      [60, "Needs improvement"],
      [40, "Poor"],
      [39, "Critical issues"],
      [0, "Critical issues"],
    ])("returns the correct label for score %i", (score, expected) => {
      expect(getReviewScoreLabel(score)).toBe(expected);
    });
  });
});
