import {
  act,
  render,
  renderHook,
  screen,
  waitFor,
} from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { ReactNode } from "react";
import {
  getCurrentUser,
  logout as logoutRequest,
  type AuthUser,
} from "@/lib/auth";
import { AuthProvider, useAuth } from "./auth-provider";

vi.mock("@/lib/auth", () => ({
  getCurrentUser: vi.fn(),
  logout: vi.fn(),
}));

const mockedGetCurrentUser = vi.mocked(getCurrentUser);
const mockedLogout = vi.mocked(logoutRequest);

const testUser: AuthUser = {
  id: "user-123",
  email: "test@example.com",
  name: "Test User",
  role: "USER",
};

function wrapper({ children }: { children: ReactNode }) {
  return <AuthProvider>{children}</AuthProvider>;
}

function AuthConsumer() {
  const { user, isLoading, isAuthenticated } = useAuth();

  return (
    <div>
      <span data-testid="loading">{String(isLoading)}</span>
      <span data-testid="authenticated">{String(isAuthenticated)}</span>
      <span data-testid="user">{user?.email ?? "none"}</span>
    </div>
  );
}

describe("AuthProvider", () => {
  beforeEach(() => {
    mockedGetCurrentUser.mockReset();
    mockedLogout.mockReset();
  });

  afterEach(() => {
    vi.clearAllMocks();
  });

  it("restores the authenticated user on initialization", async () => {
    mockedGetCurrentUser.mockResolvedValue(testUser);

    render(
      <AuthProvider>
        <AuthConsumer />
      </AuthProvider>,
    );

    expect(mockedGetCurrentUser).toHaveBeenCalledTimes(1);

    await waitFor(() => {
      expect(screen.getByTestId("loading")).toHaveTextContent("false");
      expect(screen.getByTestId("authenticated")).toHaveTextContent("true");
      expect(screen.getByTestId("user")).toHaveTextContent(testUser.email);
    });
  });

  it("sets an unauthenticated state when session restoration fails", async () => {
    mockedGetCurrentUser.mockRejectedValue(new Error("Unauthorized"));

    render(
      <AuthProvider>
        <AuthConsumer />
      </AuthProvider>,
    );

    await waitFor(() => {
      expect(screen.getByTestId("loading")).toHaveTextContent("false");
      expect(screen.getByTestId("authenticated")).toHaveTextContent("false");
      expect(screen.getByTestId("user")).toHaveTextContent("none");
    });
  });

  it("starts with the loading state enabled", () => {
    mockedGetCurrentUser.mockReturnValue(new Promise(() => {}));

    render(
      <AuthProvider>
        <AuthConsumer />
      </AuthProvider>,
    );

    expect(screen.getByTestId("loading")).toHaveTextContent("true");
    expect(screen.getByTestId("authenticated")).toHaveTextContent("false");
  });

  it("refreshes the current user", async () => {
    mockedGetCurrentUser.mockResolvedValueOnce(testUser).mockResolvedValueOnce({
      ...testUser,
      email: "updated@example.com",
    });

    const { result } = renderHook(() => useAuth(), { wrapper });

    await waitFor(() => {
      expect(result.current.user?.email).toBe(testUser.email);
    });

    await act(async () => {
      await result.current.refreshUser();
    });

    expect(result.current.user?.email).toBe("updated@example.com");
    expect(mockedGetCurrentUser).toHaveBeenCalledTimes(2);
  });

  it("clears the user when refreshing the session fails", async () => {
    mockedGetCurrentUser
      .mockResolvedValueOnce(testUser)
      .mockRejectedValueOnce(new Error("Unauthorized"));

    const { result } = renderHook(() => useAuth(), { wrapper });

    await waitFor(() => {
      expect(result.current.user).toEqual(testUser);
    });

    await act(async () => {
      await result.current.refreshUser();
    });

    expect(result.current.user).toBeNull();
    expect(result.current.isAuthenticated).toBe(false);
  });

  it("logs out and clears the authenticated user", async () => {
    mockedGetCurrentUser.mockResolvedValue(testUser);
    mockedLogout.mockResolvedValue(undefined);

    const { result } = renderHook(() => useAuth(), { wrapper });

    await waitFor(() => {
      expect(result.current.user).toEqual(testUser);
    });

    await act(async () => {
      await result.current.logout();
    });

    expect(mockedLogout).toHaveBeenCalledTimes(1);
    expect(result.current.user).toBeNull();
    expect(result.current.isAuthenticated).toBe(false);
  });

  it("clears the user even when the logout request fails", async () => {
    mockedGetCurrentUser.mockResolvedValue(testUser);
    mockedLogout.mockRejectedValue(new Error("Network error"));

    const { result } = renderHook(() => useAuth(), { wrapper });

    await waitFor(() => {
      expect(result.current.user).toEqual(testUser);
    });

    await act(async () => {
      await expect(result.current.logout()).rejects.toThrow("Network error");
    });

    expect(result.current.user).toBeNull();
    expect(result.current.isAuthenticated).toBe(false);
  });

  it("throws when useAuth is used outside AuthProvider", () => {
    const consoleError = vi
      .spyOn(console, "error")
      .mockImplementation(() => {});

    try {
      expect(() => renderHook(() => useAuth())).toThrow(
        "useAuth must be used within an AuthProvider.",
      );
    } finally {
      consoleError.mockRestore();
    }
  });
});
