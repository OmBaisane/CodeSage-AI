import { beforeEach, describe, expect, it, vi } from "vitest";

const { apiRequestMock } = vi.hoisted(() => ({
  apiRequestMock: vi.fn(),
}));

vi.mock("./api", () => ({
  apiRequest: apiRequestMock,
}));

import {
  listProjects,
  createProject,
  getProject,
  updateProject,
  deleteProject,
  listProjectFiles,
  getProjectFile,
  deleteProjectFile,
  pasteCode,
  uploadFile,
  uploadZip,
  createProjectReview,
  getProjectReviewJob,
  listProjectReviewHistory,
  getProjectReview,
  getLatestFixProposal,
  createFixProposal,
  applyFixProposal,
  rejectFixProposal,
} from "./projects";

describe("Project API", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    apiRequestMock.mockResolvedValue({});
  });

  it("lists projects", async () => {
    await listProjects();

    expect(apiRequestMock).toHaveBeenCalledWith("/projects");
  });

  it("creates a project", async () => {
    const input = {
      name: "CodeSage AI",
      description: "AI code review platform",
    };

    await createProject(input);

    expect(apiRequestMock).toHaveBeenCalledWith("/projects", {
      method: "POST",
      body: input,
    });
  });

  it("gets a project by ID", async () => {
    await getProject("project-123");

    expect(apiRequestMock).toHaveBeenCalledWith("/projects/project-123");
  });

  it("updates a project", async () => {
    const input = { name: "Updated Project" };

    await updateProject("project-123", input);

    expect(apiRequestMock).toHaveBeenCalledWith("/projects/project-123", {
      method: "PATCH",
      body: input,
    });
  });

  it("deletes a project", async () => {
    await deleteProject("project-123");

    expect(apiRequestMock).toHaveBeenCalledWith("/projects/project-123", {
      method: "DELETE",
    });
  });

  it("lists project files", async () => {
    await listProjectFiles("project-123");

    expect(apiRequestMock).toHaveBeenCalledWith("/projects/project-123/files");
  });

  it("gets a project file", async () => {
    await getProjectFile("project-123", "file-123");

    expect(apiRequestMock).toHaveBeenCalledWith(
      "/projects/project-123/files/file-123",
    );
  });

  it("deletes a project file", async () => {
    await deleteProjectFile("project-123", "file-123");

    expect(apiRequestMock).toHaveBeenCalledWith(
      "/projects/project-123/files/file-123",
      {
        method: "DELETE",
      },
    );
  });

  it("pastes code into a project", async () => {
    const input = {
      path: "src/example.ts",
      content: "console.log('hello');",
    };

    await pasteCode("project-123", input);

    expect(apiRequestMock).toHaveBeenCalledWith(
      "/projects/project-123/files/paste",
      {
        method: "POST",
        body: input,
      },
    );
  });

  it("uploads a file using FormData", async () => {
    const file = new File(["console.log('hello');"], "example.ts", {
      type: "text/plain",
    });

    await uploadFile("project-123", file);

    const [path, options] = apiRequestMock.mock.calls[0];

    expect(path).toBe("/projects/project-123/files/upload");
    expect(options.method).toBe("POST");
    expect(options.body).toBeInstanceOf(FormData);
    expect(options.body.get("file")).toBeInstanceOf(File);
  });

  it("uploads a ZIP using FormData", async () => {
    const file = new File(["zip-content"], "project.zip", {
      type: "application/zip",
    });

    await uploadZip("project-123", file);

    const [path, options] = apiRequestMock.mock.calls[0];

    expect(path).toBe("/projects/project-123/files/upload-zip");
    expect(options.method).toBe("POST");
    expect(options.body).toBeInstanceOf(FormData);
    expect(options.body.get("file")).toBeInstanceOf(File);
  });

  it("creates a project review", async () => {
    await createProjectReview("project-123");

    expect(apiRequestMock).toHaveBeenCalledWith(
      "/projects/project-123/reviews",
      {
        method: "POST",
      },
    );
  });

  it("gets a project review job", async () => {
    await getProjectReviewJob("project-123", "job-123");

    expect(apiRequestMock).toHaveBeenCalledWith(
      "/projects/project-123/reviews/jobs/job-123",
    );
  });

  it("lists review history with default pagination", async () => {
    await listProjectReviewHistory("project-123");

    expect(apiRequestMock).toHaveBeenCalledWith(
      "/projects/project-123/reviews?page=1&limit=10",
    );
  });

  it("lists review history with custom pagination", async () => {
    await listProjectReviewHistory("project-123", 3, 25);

    expect(apiRequestMock).toHaveBeenCalledWith(
      "/projects/project-123/reviews?page=3&limit=25",
    );
  });

  it("gets a specific project review", async () => {
    await getProjectReview("project-123", "review-123");

    expect(apiRequestMock).toHaveBeenCalledWith(
      "/projects/project-123/reviews/review-123",
    );
  });
});

describe("AI Fix Assistant API", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    apiRequestMock.mockResolvedValue({});
  });

  it("loads the latest saved finding proposal", async () => {
    await getLatestFixProposal("project-1", "review-1", "finding-1");
    expect(apiRequestMock).toHaveBeenCalledWith(
      "/projects/project-1/reviews/review-1/findings/finding-1/fixes",
    );
  });

  it("generates a finding-specific fix proposal", async () => {
    await createFixProposal("project-1", "review-1", "finding-1");
    expect(apiRequestMock).toHaveBeenCalledWith(
      "/projects/project-1/reviews/review-1/findings/finding-1/fixes",
      { method: "POST" },
    );
  });

  it("applies a proposal only through the explicit apply endpoint", async () => {
    await applyFixProposal("project-1", "proposal-1");
    expect(apiRequestMock).toHaveBeenCalledWith(
      "/projects/project-1/fixes/proposal-1/apply",
      { method: "POST" },
    );
  });

  it("rejects a pending proposal", async () => {
    await rejectFixProposal("project-1", "proposal-1");
    expect(apiRequestMock).toHaveBeenCalledWith(
      "/projects/project-1/fixes/proposal-1/reject",
      { method: "POST" },
    );
  });
});
