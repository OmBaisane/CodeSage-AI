"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useState,
  type FormEvent,
} from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

import { useAuth } from "@/components/auth-provider";
import { ProjectCard } from "@/components/dashboard/project-card";
import { AppShell } from "@/components/layout/app-shell";
import { DashboardIcon } from "@/components/dashboard/dashboard-icon";
import { ApiError } from "@/lib/api";
import { createProject, listProjects, type Project } from "@/lib/projects";

type SortOption = "updated" | "created" | "name";

export default function ProjectsPage() {
  const router = useRouter();
  const { user, isLoading: isAuthLoading } = useAuth();

  const [projects, setProjects] = useState<Project[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [sortBy, setSortBy] = useState<SortOption>("updated");
  const [error, setError] = useState("");
  const [loadError, setLoadError] = useState("");
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [projectName, setProjectName] = useState("");
  const [description, setDescription] = useState("");
  const [isCreating, setIsCreating] = useState(false);

  const loadProjects = useCallback(async () => {
    setIsLoading(true);
    setLoadError("");

    try {
      const result = await listProjects();
      setProjects(result);
      setLoadError("");
    } catch (err) {
      setLoadError(
        err instanceof ApiError
          ? err.message
          : "Unable to load projects. Please try again.",
      );
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    if (isAuthLoading) return;

    if (!user) {
      router.replace("/login");
      return;
    }

    const timer = window.setTimeout(() => {
      void loadProjects();
    }, 0);

    return () => window.clearTimeout(timer);
  }, [user, isAuthLoading, router, loadProjects]);

  const filteredProjects = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();

    return projects
      .filter(
        (project) =>
          !query ||
          project.name.toLowerCase().includes(query) ||
          (project.description ?? "").toLowerCase().includes(query),
      )
      .sort((a, b) => {
        if (sortBy === "created") {
          return (
            new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
          );
        }

        if (sortBy === "name") {
          return a.name.localeCompare(b.name);
        }

        return (
          new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime()
        );
      });
  }, [projects, searchQuery, sortBy]);

  async function handleCreateProject(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const name = projectName.trim();

    if (!name) {
      setError("Please enter a project name.");
      return;
    }

    setIsCreating(true);
    setError("");

    try {
      const project = await createProject({
        name,
        description: description.trim() || null,
      });

      setProjectName("");
      setDescription("");
      setShowCreateForm(false);
      setProjects((current) => [project, ...current]);
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : "Unable to create project. Please try again.",
      );
    } finally {
      setIsCreating(false);
    }
  }

  if (isAuthLoading || (!user && !isAuthLoading)) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-background">
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-primary border-t-transparent" />
      </main>
    );
  }

  return (
    <AppShell
      title="Your Projects"
      subtitle="Manage, organize and explore all your codebases."
      projectCount={projects.length}
      actions={
        <button
          type="button"
          onClick={() => setShowCreateForm((value) => !value)}
          className="inline-flex h-10 items-center justify-center gap-2 rounded-xl bg-primary px-4 text-sm font-semibold text-white shadow-lg shadow-primary/20 transition hover:opacity-90"
        >
          <DashboardIcon name="plus" size={17} />
          <span className="hidden sm:inline">New project</span>
          <span className="sm:hidden">Create</span>
        </button>
      }
    >
      {error && (
        <div
          role="alert"
          className="mt-6 flex items-center justify-between gap-4 rounded-xl border border-danger/20 bg-danger/5 px-4 py-3 text-sm text-danger"
        >
          <span>{error}</span>
          <button
            type="button"
            onClick={() => setError("")}
            aria-label="Dismiss error"
            className="text-lg"
          >
            ×
          </button>
        </div>
      )}

      {showCreateForm && (
        <section className="mt-8 rounded-2xl border border-primary/30 bg-surface p-6 shadow-lg shadow-primary/5 sm:p-8">
          <h2 className="text-xl font-bold">Create a project</h2>
          <p className="mt-2 text-sm text-muted">
            Add a new codebase to your workspace.
          </p>

          <form onSubmit={handleCreateProject} className="mt-6 space-y-4">
            <div>
              <label
                htmlFor="project-name"
                className="mb-2 block text-sm font-medium"
              >
                Project name
              </label>
              <input
                id="project-name"
                value={projectName}
                onChange={(event) => setProjectName(event.target.value)}
                placeholder="e.g. My Next.js App"
                maxLength={120}
                required
                className="h-11 w-full rounded-xl border border-border bg-background px-4 text-sm outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/15"
              />
            </div>

            <div>
              <label
                htmlFor="project-description"
                className="mb-2 block text-sm font-medium"
              >
                Description <span className="text-muted">(optional)</span>
              </label>
              <textarea
                id="project-description"
                value={description}
                onChange={(event) => setDescription(event.target.value)}
                placeholder="What are you building?"
                rows={3}
                maxLength={500}
                className="w-full resize-y rounded-xl border border-border bg-background px-4 py-3 text-sm outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/15"
              />
            </div>

            <div className="flex flex-wrap gap-3">
              <button
                type="submit"
                disabled={isCreating}
                className="inline-flex h-10 items-center justify-center gap-2 rounded-xl bg-primary px-5 text-sm font-semibold text-white transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {isCreating ? "Creating..." : "Create project"}
              </button>

              <button
                type="button"
                disabled={isCreating}
                onClick={() => setShowCreateForm(false)}
                className="h-10 rounded-xl border border-border px-5 text-sm font-medium transition hover:bg-background"
              >
                Cancel
              </button>
            </div>
          </form>
        </section>
      )}

      <section className="mt-9">
        <div className="mb-5 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <div className="flex items-center gap-3">
              <h2 className="text-lg font-bold">All projects</h2>
              <span className="rounded-lg bg-primary/10 px-2.5 py-1 text-xs font-semibold text-primary">
                {projects.length}
              </span>
            </div>

            <p className="mt-1 text-xs text-muted">
              {filteredProjects.length} projects displayed
            </p>
          </div>

          <div className="flex flex-col gap-3 sm:flex-row">
            <div className="relative flex-1 sm:w-72">
              <div className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted">
                <DashboardIcon name="search" size={17} />
              </div>

              <input
                aria-label="Search projects"
                placeholder="Search your projects..."
                value={searchQuery}
                onChange={(event) => setSearchQuery(event.target.value)}
                className="h-11 w-full rounded-xl border border-border bg-surface pl-10 pr-4 text-sm outline-none transition placeholder:text-muted focus:border-primary focus:ring-2 focus:ring-primary/15"
              />
            </div>

            <select
              aria-label="Sort projects"
              value={sortBy}
              onChange={(event) => setSortBy(event.target.value as SortOption)}
              className="h-11 rounded-xl border border-border bg-surface px-4 text-sm outline-none focus:border-primary"
            >
              <option value="updated">Recently updated</option>
              <option value="created">Recently created</option>
              <option value="name">Name (A–Z)</option>
            </select>
          </div>
        </div>

        {isLoading ? (
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {[1, 2, 3, 6, 7, 8].map((item) => (
              <div
                key={item}
                className="h-56 animate-pulse rounded-2xl border border-border bg-surface"
              />
            ))}
          </div>
        ) : loadError ? (
          <div
            role="alert"
            className="rounded-2xl border border-danger/30 bg-danger/5 px-6 py-12 text-center"
          >
            <h3 className="text-lg font-semibold">Unable to load projects</h3>
            <p className="mx-auto mt-2 max-w-md text-sm text-muted">
              {loadError}
            </p>
            <button
              type="button"
              onClick={() => void loadProjects()}
              className="mt-5 rounded-xl bg-primary px-5 py-2.5 text-sm font-semibold text-white transition hover:opacity-90"
            >
              Try again
            </button>
          </div>
        ) : projects.length === 0 ? (
          <div className="rounded-3xl border border-dashed border-border bg-surface px-6 py-16 text-center">
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-primary/10 text-primary">
              <DashboardIcon name="code" size={30} />
            </div>

            <h3 className="mt-6 text-xl font-bold">
              Your workspace starts here
            </h3>

            <p className="mx-auto mt-3 max-w-md text-sm leading-6 text-muted">
              Create your first project to organize your code and unlock
              AI-powered code analysis.
            </p>

            <button
              type="button"
              onClick={() => setShowCreateForm(true)}
              className="mt-7 inline-flex h-11 items-center gap-2 rounded-xl bg-primary px-5 text-sm font-semibold text-white transition hover:opacity-90"
            >
              <DashboardIcon name="plus" size={17} />
              Create your first project
            </button>
          </div>
        ) : filteredProjects.length === 0 ? (
          <div className="rounded-2xl border border-border bg-surface px-6 py-14 text-center">
            <DashboardIcon name="search" size={28} />
            <h3 className="mt-4 text-lg font-semibold">No matching projects</h3>
            <p className="mt-2 text-sm text-muted">Try another search term.</p>
            <button
              type="button"
              onClick={() => setSearchQuery("")}
              className="mt-5 rounded-xl border border-border px-4 py-2 text-sm font-medium transition hover:bg-background"
            >
              Clear search
            </button>
          </div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {filteredProjects.map((project) => (
              <ProjectCard key={project.id} project={project} />
            ))}
          </div>
        )}
      </section>

      <footer className="mt-16 flex flex-col justify-between gap-3 border-t border-border py-6 text-xs text-muted sm:flex-row sm:items-center">
        <p>© {new Date().getFullYear()} CodeSage AI. Built for developers.</p>
        <Link href="/dashboard" className="transition hover:text-primary">
          Return to dashboard
        </Link>
      </footer>
    </AppShell>
  );
}
