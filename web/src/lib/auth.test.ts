import { beforeEach, describe, expect, it, vi } from "vitest";

const { apiRequestMock } = vi.hoisted(() => ({
  apiRequestMock: vi.fn(),
}));

vi.mock("./api", () => ({
  apiRequest: apiRequestMock,
}));

import {
  getCurrentUser,
  login,
  logout,
  register,
} from "./auth";

describe("Authentication API", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  const user = {
    id: "user-123",
    email: "test@example.com",
    role: "USER" as const,
  };

  it("registers a user and retrieves the current user", async () => {
    apiRequestMock
      .mockResolvedValueOnce({ success: true })
      .mockResolvedValueOnce({ user });

    const input = {
      email: "test@example.com",
      password: "SecurePassword123!",
    };

    await expect(register(input)).resolves.toEqual(user);

    expect(apiRequestMock).toHaveBeenNthCalledWith(
      1,
      "/auth/register",
      {
        method: "POST",
        body: input,
      },
    );

    expect(apiRequestMock).toHaveBeenNthCalledWith(
      2,
      "/auth/me",
    );
  });

  it("logs in a user and retrieves the current user", async () => {
    apiRequestMock
      .mockResolvedValueOnce({ success: true })
      .mockResolvedValueOnce({ user });

    const input = {
      email: "test@example.com",
      password: "SecurePassword123!",
    };

    await expect(login(input)).resolves.toEqual(user);

    expect(apiRequestMock).toHaveBeenNthCalledWith(
      1,
      "/auth/login",
      {
        method: "POST",
        body: input,
      },
    );

    expect(apiRequestMock).toHaveBeenNthCalledWith(
      2,
      "/auth/me",
    );
  });

  it("retrieves the current authenticated user", async () => {
    apiRequestMock.mockResolvedValueOnce({ user });

    await expect(getCurrentUser()).resolves.toEqual(user);

    expect(apiRequestMock).toHaveBeenCalledWith("/auth/me");
  });

  it("logs out the current user", async () => {
    apiRequestMock.mockResolvedValueOnce(undefined);

    await expect(logout()).resolves.toBeUndefined();

    expect(apiRequestMock).toHaveBeenCalledWith(
      "/auth/logout",
      {
        method: "POST",
      },
    );
  });

  it("propagates registration errors", async () => {
    const error = new Error("Registration failed");

    apiRequestMock.mockRejectedValueOnce(error);

    await expect(
      register({
        email: "test@example.com",
        password: "SecurePassword123!",
      }),
    ).rejects.toThrow("Registration failed");
  });

  it("propagates login errors", async () => {
    const error = new Error("Invalid credentials");

    apiRequestMock.mockRejectedValueOnce(error);

    await expect(
      login({
        email: "test@example.com",
        password: "SecurePassword123!",
      }),
    ).rejects.toThrow("Invalid credentials");
  });
});
