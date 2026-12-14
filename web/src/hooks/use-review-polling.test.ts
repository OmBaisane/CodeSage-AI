import { act, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { getProjectReviewJob } from "@/lib/projects";
import { useReviewPolling } from "./use-review-polling";
import type { ReviewJobResponse } from "@/lib/projects";

vi.mock("@/lib/projects", () => ({
  getProjectReviewJob: vi.fn(),
}));

const mockedGetProjectReviewJob = vi.mocked(getProjectReviewJob);

function createJob(
  status: ReviewJobResponse["status"],
): ReviewJobResponse {
  return {
    id: "job-123",
    status,
    attempts: 1,
    errorCode: null,
    createdAt: "2026-12-12T10:00:00.000Z",
    startedAt: null,
    finishedAt: null,
    review: null,
  };
}

describe("useReviewPolling", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    mockedGetProjectReviewJob.mockReset();
  });

  afterEach(() => {
    vi.clearAllTimers();
    vi.useRealTimers();
  });

  it("does not poll before startPolling is called", () => {
    renderHook(() => useReviewPolling("project-123"));

    expect(mockedGetProjectReviewJob).not.toHaveBeenCalled();
  });

  it("fetches the job immediately after polling starts", async () => {
    mockedGetProjectReviewJob.mockResolvedValue(createJob("PROCESSING"));

    const { result } = renderHook(() =>
      useReviewPolling("project-123"),
    );

    await act(async () => {
      result.current.startPolling("job-123");
    });

    expect(mockedGetProjectReviewJob).toHaveBeenCalledWith(
      "project-123",
      "job-123",
    );
    expect(result.current.reviewJob?.status).toBe("PROCESSING");
  });

  it("polls again after two seconds while processing", async () => {
    mockedGetProjectReviewJob.mockResolvedValue(createJob("PROCESSING"));

    const { result } = renderHook(() =>
      useReviewPolling("project-123"),
    );

    await act(async () => {
      result.current.startPolling("job-123");
    });

    expect(mockedGetProjectReviewJob).toHaveBeenCalledTimes(1);

    await act(async () => {
      await vi.advanceTimersByTimeAsync(2000);
    });

    expect(mockedGetProjectReviewJob).toHaveBeenCalledTimes(2);
  });

  it.each(["COMPLETED", "FAILED", "CANCELLED"] as const)(
    "stops polling when the job is %s",
    async (status) => {
      mockedGetProjectReviewJob.mockResolvedValue(createJob(status));

      const { result } = renderHook(() =>
        useReviewPolling("project-123"),
      );

      await act(async () => {
        result.current.startPolling("job-123");
      });

      expect(result.current.reviewJob?.status).toBe(status);

      await act(async () => {
        await vi.advanceTimersByTimeAsync(10000);
      });

      expect(mockedGetProjectReviewJob).toHaveBeenCalledTimes(1);
    },
  );

  it("retries after five seconds when the API request fails", async () => {
    mockedGetProjectReviewJob
      .mockRejectedValueOnce(new Error("Network error"))
      .mockResolvedValueOnce(createJob("COMPLETED"));

    const { result } = renderHook(() =>
      useReviewPolling("project-123"),
    );

    await act(async () => {
      result.current.startPolling("job-123");
    });

    expect(mockedGetProjectReviewJob).toHaveBeenCalledTimes(1);

    await act(async () => {
      await vi.advanceTimersByTimeAsync(4999);
    });

    expect(mockedGetProjectReviewJob).toHaveBeenCalledTimes(1);

    await act(async () => {
      await vi.advanceTimersByTimeAsync(1);
    });

    expect(mockedGetProjectReviewJob).toHaveBeenCalledTimes(2);
    expect(result.current.reviewJob?.status).toBe("COMPLETED");
  });

  it("cleans up pending polling timers when unmounted", async () => {
    mockedGetProjectReviewJob.mockResolvedValue(createJob("PROCESSING"));

    const { result, unmount } = renderHook(() =>
      useReviewPolling("project-123"),
    );

    await act(async () => {
      result.current.startPolling("job-123");
    });

    expect(vi.getTimerCount()).toBe(1);

    unmount();

    expect(vi.getTimerCount()).toBe(0);

    await act(async () => {
      await vi.advanceTimersByTimeAsync(5000);
    });

    expect(mockedGetProjectReviewJob).toHaveBeenCalledTimes(1);
  });
});
