import { afterEach, describe, expect, it, vi } from "vitest";

async function loadApi(apiUrl?: string) {
  vi.resetModules();

  if (apiUrl === undefined) {
    vi.stubEnv("NEXT_PUBLIC_API_URL", "");
  } else {
    vi.stubEnv("NEXT_PUBLIC_API_URL", apiUrl);
  }

  return import("./api");
}

function createResponse({
  status = 200,
  body = {},
  contentType = "application/json",
}: {
  status?: number;
  body?: unknown;
  contentType?: string;
} = {}) {
  return {
    status,
    ok: status >= 200 && status < 300,
    headers: new Headers({
      "content-type": contentType,
    }),
    json: vi.fn().mockResolvedValue(body),
    text: vi.fn().mockResolvedValue(
      typeof body === "string" ? body : "",
    ),
  } as unknown as Response;
}

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  vi.resetModules();
});

describe("apiRequest", () => {
  it("throws when API URL is not configured", async () => {
    const { apiRequest } = await loadApi();

    await expect(apiRequest("/auth/me")).rejects.toThrow(
      "NEXT_PUBLIC_API_URL is not configured.",
    );
  });

  it("normalizes the API URL and includes credentials", async () => {
    const { apiRequest } = await loadApi("https://api.example.com///");

    const fetchMock = vi.fn().mockResolvedValue(
      createResponse({ body: { success: true } }),
    );

    vi.stubGlobal("fetch", fetchMock);

    await apiRequest("/auth/me");

    expect(fetchMock).toHaveBeenCalledWith(
      "https://api.example.com/auth/me",
      expect.objectContaining({
        credentials: "include",
      }),
    );
  });

  it("sends the Accept header", async () => {
    const { apiRequest } = await loadApi("https://api.example.com");

    const fetchMock = vi.fn().mockResolvedValue(createResponse());

    vi.stubGlobal("fetch", fetchMock);

    await apiRequest("/auth/me");

    const options = fetchMock.mock.calls[0][1] as RequestInit;

    expect(new Headers(options.headers).get("Accept")).toBe(
      "application/json",
    );
  });

  it("serializes JSON request bodies", async () => {
    const { apiRequest } = await loadApi("https://api.example.com");

    const fetchMock = vi.fn().mockResolvedValue(createResponse());

    vi.stubGlobal("fetch", fetchMock);

    await apiRequest("/projects", {
      method: "POST",
      body: { name: "CodeSage AI" },
    });

    const options = fetchMock.mock.calls[0][1] as RequestInit;

    expect(options.body).toBe(
      JSON.stringify({ name: "CodeSage AI" }),
    );

    expect(new Headers(options.headers).get("Content-Type")).toBe(
      "application/json",
    );
  });

  it("does not override FormData content type", async () => {
    const { apiRequest } = await loadApi("https://api.example.com");

    const fetchMock = vi.fn().mockResolvedValue(createResponse());

    vi.stubGlobal("fetch", fetchMock);

    const formData = new FormData();
    formData.append("file", new Blob(["test"]), "test.txt");

    await apiRequest("/projects/upload", {
      method: "POST",
      body: formData,
    });

    const options = fetchMock.mock.calls[0][1] as RequestInit;

    expect(options.body).toBe(formData);
    expect(
      new Headers(options.headers).has("Content-Type"),
    ).toBe(false);
  });

  it("returns undefined for 204 responses", async () => {
    const { apiRequest } = await loadApi("https://api.example.com");

    const fetchMock = vi.fn().mockResolvedValue(
      createResponse({ status: 204 }),
    );

    vi.stubGlobal("fetch", fetchMock);

    await expect(apiRequest("/projects/1")).resolves.toBeUndefined();
  });

  it("returns parsed JSON responses", async () => {
    const { apiRequest } = await loadApi("https://api.example.com");

    const fetchMock = vi.fn().mockResolvedValue(
      createResponse({
        body: { id: "123", name: "CodeSage AI" },
      }),
    );

    vi.stubGlobal("fetch", fetchMock);

    await expect(apiRequest("/projects/123")).resolves.toEqual({
      id: "123",
      name: "CodeSage AI",
    });
  });

  it("throws ApiError with a string error message", async () => {
    const { apiRequest, ApiError } = await loadApi(
      "https://api.example.com",
    );

    const fetchMock = vi.fn().mockResolvedValue(
      createResponse({
        status: 400,
        body: "Invalid request",
        contentType: "text/plain",
      }),
    );

    vi.stubGlobal("fetch", fetchMock);

    await expect(apiRequest("/projects")).rejects.toMatchObject({
      name: "ApiError",
      message: "Invalid request",
      status: 400,
    });

    expect(ApiError).toBeDefined();
  });

  it("joins validation error messages", async () => {
    const { apiRequest } = await loadApi("https://api.example.com");

    const fetchMock = vi.fn().mockResolvedValue(
      createResponse({
        status: 400,
        body: {
          message: ["Name is required", "Invalid project"],
        },
      }),
    );

    vi.stubGlobal("fetch", fetchMock);

    await expect(apiRequest("/projects")).rejects.toMatchObject({
      message: "Name is required, Invalid project",
      status: 400,
    });
  });

  it("uses a fallback message for unknown errors", async () => {
    const { apiRequest } = await loadApi("https://api.example.com");

    const fetchMock = vi.fn().mockResolvedValue(
      createResponse({
        status: 500,
        body: {},
      }),
    );

    vi.stubGlobal("fetch", fetchMock);

    await expect(apiRequest("/projects")).rejects.toThrow(
      "Something went wrong. Please try again.",
    );
  });
});
