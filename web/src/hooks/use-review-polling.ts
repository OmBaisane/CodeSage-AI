"use client";

import { useCallback, useEffect, useState } from "react";
import { getProjectReviewJob, type ReviewJobResponse } from "@/lib/projects";

export function useReviewPolling(projectId: string) {
  const [reviewJobId, setReviewJobId] = useState<string | null>(null);
  const [reviewJob, setReviewJob] = useState<ReviewJobResponse | null>(null);

  const startPolling = useCallback((jobId: string) => {
    setReviewJob(null);
    setReviewJobId(jobId);
  }, []);

  useEffect(() => {
    if (!reviewJobId) return;

    let active = true;
    let timeout: ReturnType<typeof setTimeout> | undefined;

    async function pollReview() {
      try {
        const result = await getProjectReviewJob(projectId, reviewJobId!);

        if (!active) return;

        setReviewJob(result);

        const isFinished =
          result.status === "COMPLETED" ||
          result.status === "FAILED" ||
          result.status === "CANCELLED";

        if (!isFinished) {
          timeout = setTimeout(() => {
            void pollReview();
          }, 2000);
        }
      } catch {
        if (!active) return;

        timeout = setTimeout(() => {
          void pollReview();
        }, 5000);
      }
    }

    void pollReview();

    return () => {
      active = false;

      if (timeout) {
        clearTimeout(timeout);
      }
    };
  }, [projectId, reviewJobId]);

  return {
    reviewJob,
    startPolling,
  };
}
