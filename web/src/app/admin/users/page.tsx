"use client";

import { useCallback, useEffect, useState } from "react";
import { apiRequest, ApiError } from "@/lib/api";

interface AdminUser {
  id: string;
  email: string;
  role: "USER" | "ADMIN";
  status: "ACTIVE" | "SUSPENDED";
  createdAt: string;
  updatedAt: string;
  _count: {
    projects: number;
  };
}

interface UsersResponse {
  data: AdminUser[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

function getErrorMessage(error: unknown): string {
  return error instanceof ApiError
    ? error.message
    : "Something went wrong. Please try again.";
}

export default function AdminUsersPage() {
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);

  const [isLoading, setIsLoading] = useState(true);
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const loadUsers = useCallback(async () => {
    setIsLoading(true);
    setError("");

    try {
      const params = new URLSearchParams({
        page: String(page),
        limit: "20",
      });

      if (search) {
        params.set("search", search);
      }

      const result = await apiRequest<UsersResponse>(
        `/admin/users?${params.toString()}`,
      );

      setUsers(result.data);
      setTotal(result.pagination.total);
      setTotalPages(Math.max(1, result.pagination.totalPages));
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setIsLoading(false);
    }
  }, [page, search]);

  useEffect(() => {
    let isActive = true;

    async function fetchUsers() {
      setError("");

      try {
        const params = new URLSearchParams({
          page: String(page),
          limit: "20",
        });

        if (search) {
          params.set("search", search);
        }

        const result = await apiRequest<UsersResponse>(
          `/admin/users?${params.toString()}`,
        );

        if (isActive) {
          setUsers(result.data);
          setTotal(result.pagination.total);
          setTotalPages(Math.max(1, result.pagination.totalPages));
        }
      } catch (err) {
        if (isActive) {
          setError(getErrorMessage(err));
        }
      } finally {
        if (isActive) {
          setIsLoading(false);
        }
      }
    }

    void fetchUsers();

    return () => {
      isActive = false;
    };
  }, [page, search]);

  async function updateUser(user: AdminUser, type: "status" | "role") {
    const nextStatus = user.status === "ACTIVE" ? "SUSPENDED" : "ACTIVE";

    const nextRole = user.role === "USER" ? "ADMIN" : "USER";

    const action =
      type === "status"
        ? `${nextStatus.toLowerCase()} this account`
        : `change this user's role to ${nextRole}`;

    if (
      !window.confirm(`Are you sure you want to ${action}?\n\n${user.email}`)
    ) {
      return;
    }

    setUpdatingId(user.id);
    setError("");
    setSuccess("");

    try {
      await apiRequest(`/admin/users/${user.id}/${type}`, {
        method: "PATCH",
        body: type === "status" ? { status: nextStatus } : { role: nextRole },
      });

      setSuccess(
        type === "status"
          ? `Account ${nextStatus.toLowerCase()} successfully.`
          : `User role changed to ${nextRole} successfully.`,
      );

      await loadUsers();
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setUpdatingId(null);
    }
  }

  function handleSearch(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPage(1);
    setSearch(searchInput.trim());
  }

  function clearSearch() {
    setSearchInput("");
    setSearch("");
    setPage(1);
  }

  return (
    <div>
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <span className="rounded-full bg-primary-subtle px-3 py-1 text-xs font-semibold text-primary">
            Administration
          </span>

          <h2 className="mt-4 text-3xl font-bold tracking-tight">
            User Management
          </h2>

          <p className="mt-2 text-sm text-muted">
            Manage platform accounts, permissions and access.
          </p>
        </div>

        <div className="rounded-xl border border-border bg-card px-5 py-3">
          <p className="text-xs text-muted">Total registered users</p>
          <p className="mt-1 text-2xl font-bold">
            {isLoading ? "—" : total.toLocaleString()}
          </p>
        </div>
      </div>

      <form
        onSubmit={handleSearch}
        className="mt-8 flex flex-col gap-3 sm:flex-row"
      >
        <input
          aria-label="Search users by email"
          type="search"
          value={searchInput}
          onChange={(event) => setSearchInput(event.target.value)}
          placeholder="Search users by email..."
          maxLength={254}
          className="min-h-11 flex-1 rounded-lg border border-border bg-card px-4 text-sm outline-none transition focus:border-primary"
        />

        <button
          type="submit"
          disabled={isLoading}
          className="min-h-11 rounded-lg bg-primary px-6 text-sm font-semibold text-white transition hover:opacity-90 disabled:opacity-50"
        >
          Search
        </button>

        {search && (
          <button
            type="button"
            onClick={clearSearch}
            className="min-h-11 rounded-lg border border-border px-5 text-sm font-medium transition hover:bg-muted/10"
          >
            Clear
          </button>
        )}
      </form>

      {error && (
        <div
          role="alert"
          className="mt-5 rounded-lg border border-danger/30 bg-danger/10 p-4 text-sm text-danger"
        >
          {error}
          <button
            onClick={() => void loadUsers()}
            className="ml-3 font-semibold underline"
          >
            Retry
          </button>
        </div>
      )}

      {success && (
        <div
          role="status"
          className="mt-5 rounded-lg border border-success/30 bg-success/10 p-4 text-sm text-success"
        >
          {success}
        </div>
      )}

      <div className="mt-6 overflow-hidden rounded-xl border border-border bg-card">
        <div className="flex items-center justify-between border-b border-border px-5 py-4">
          <div>
            <h3 className="font-semibold">Registered accounts</h3>
            <p className="mt-1 text-xs text-muted">
              {search ? `Search results for "${search}"` : "All platform users"}
            </p>
          </div>

          <button
            onClick={() => void loadUsers()}
            disabled={isLoading}
            className="rounded-lg border border-border px-3 py-2 text-xs font-medium transition hover:bg-muted/10 disabled:opacity-50"
          >
            ↻ Refresh
          </button>
        </div>

        {isLoading ? (
          <div className="p-12 text-center text-sm text-muted">
            Loading users...
          </div>
        ) : users.length === 0 ? (
          <div className="p-12 text-center">
            <p className="font-medium">No users found</p>
            <p className="mt-2 text-sm text-muted">
              Try searching with another email address.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-212.5 text-left text-sm">
              <thead className="border-b border-border bg-muted/5 text-xs text-muted">
                <tr>
                  <th scope="col" className="px-5 py-4 font-semibold">
                    User
                  </th>
                  <th scope="col" className="px-5 py-4 font-semibold">
                    Role
                  </th>
                  <th scope="col" className="px-5 py-4 font-semibold">
                    Status
                  </th>
                  <th scope="col" className="px-5 py-4 font-semibold">
                    Projects
                  </th>
                  <th scope="col" className="px-5 py-4 font-semibold">
                    Registered
                  </th>
                  <th
                    scope="col"
                    className="px-5 py-4 text-right font-semibold"
                  >
                    Actions
                  </th>
                </tr>
              </thead>

              <tbody className="divide-y divide-border">
                {users.map((user) => (
                  <tr key={user.id} className="transition hover:bg-muted/5">
                    <td className="px-5 py-4">
                      <p className="font-medium">{user.email}</p>
                      <p className="mt-1 font-mono text-[10px] text-muted">
                        {user.id}
                      </p>
                    </td>

                    <td className="px-5 py-4">
                      <span
                        className={`rounded-full px-3 py-1 text-xs font-semibold ${
                          user.role === "ADMIN"
                            ? "bg-primary/10 text-primary"
                            : "bg-muted/10 text-muted"
                        }`}
                      >
                        {user.role}
                      </span>
                    </td>

                    <td className="px-5 py-4">
                      <span
                        className={`rounded-full px-3 py-1 text-xs font-semibold ${
                          user.status === "ACTIVE"
                            ? "bg-success/10 text-success"
                            : "bg-danger/10 text-danger"
                        }`}
                      >
                        {user.status}
                      </span>
                    </td>

                    <td className="px-5 py-4">{user._count.projects}</td>

                    <td className="px-5 py-4 text-muted">
                      {new Date(user.createdAt).toLocaleDateString()}
                    </td>

                    <td className="px-5 py-4">
                      <div className="flex justify-end gap-2">
                        <button
                          onClick={() => void updateUser(user, "status")}
                          disabled={
                            updatingId !== null || user.role === "ADMIN"
                          }
                          title={
                            user.role === "ADMIN"
                              ? "Admin account status cannot be changed here"
                              : undefined
                          }
                          className="rounded-lg border border-border px-3 py-2 text-xs font-medium transition hover:bg-muted/10 disabled:cursor-not-allowed disabled:opacity-40"
                        >
                          {updatingId === user.id
                            ? "Updating..."
                            : user.status === "ACTIVE"
                              ? "Suspend"
                              : "Activate"}
                        </button>

                        <button
                          onClick={() => void updateUser(user, "role")}
                          disabled={updatingId !== null}
                          className="rounded-lg border border-border px-3 py-2 text-xs font-medium transition hover:bg-primary/10 hover:text-primary disabled:cursor-not-allowed disabled:opacity-40"
                        >
                          {user.role === "ADMIN" ? "Demote" : "Promote"}
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        <div className="flex flex-col justify-between gap-3 border-t border-border px-5 py-4 sm:flex-row sm:items-center">
          <p className="text-xs text-muted">
            Page {page} of {totalPages} · {total} users
          </p>

          <div className="flex gap-2">
            <button
              onClick={() => setPage((current) => Math.max(1, current - 1))}
              disabled={page <= 1 || isLoading}
              className="rounded-lg border border-border px-4 py-2 text-xs font-medium disabled:cursor-not-allowed disabled:opacity-40"
            >
              Previous
            </button>

            <button
              onClick={() =>
                setPage((current) => Math.min(totalPages, current + 1))
              }
              disabled={page >= totalPages || isLoading}
              className="rounded-lg border border-border px-4 py-2 text-xs font-medium disabled:cursor-not-allowed disabled:opacity-40"
            >
              Next
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
