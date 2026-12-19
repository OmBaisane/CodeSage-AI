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
import { ApiError } from "@/lib/api";
import {
  createProject as createProjectRequest,
  listProjects,
  type Project,
} from "@/lib/projects";
import { getDashboardOverview, type DashboardOverview } from "@/lib/dashboard";
import { useAuth } from "@/components/auth-provider";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { DashboardIcon as Icon } from "@/components/dashboard/dashboard-icon";
import { DashboardStats } from "@/components/dashboard/dashboard-stats";
import { DashboardInsights } from "@/components/dashboard/dashboard-insights";
import { ProjectCard } from "@/components/dashboard/project-card";
import { AppShell } from "@/components/layout/app-shell";

type ProjectSortOption = "updated" | "created" | "name";

export default function DashboardPage() {
  const router = useRouter();
  const { user, isLoading: isAuthLoading } = useAuth();

  const [projects, setProjects] = useState<Project[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isCreating, setIsCreating] = useState(false);
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [projectName, setProjectName] = useState("");
  const [description, setDescription] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [sortBy, setSortBy] = useState<ProjectSortOption>("updated");
  const [error, setError] = useState("");
  const [loadError, setLoadError] = useState("");
  const [dashboardOverview, setDashboardOverview] =
    useState<DashboardOverview | null>(null);
  const [isDashboardLoading, setIsDashboardLoading] = useState(true);

  useEffect(() => {
    if (!isAuthLoading && !user) {
      router.replace("/login");
    }
  }, [isAuthLoading, user, router]);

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
          : "Unable to load your projects. Please try again.",
      );
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    if (isAuthLoading || !user) return;

    const timer = window.setTimeout(() => {
      void loadProjects();
    }, 0);

    return () => window.clearTimeout(timer);
  }, [user, isAuthLoading, loadProjects]);

  const loadDashboardOverview = useCallback(async () => {
    setIsDashboardLoading(true);

    try {
      const result = await getDashboardOverview();
      setDashboardOverview(result);
    } catch {
      setDashboardOverview(null);
    } finally {
      setIsDashboardLoading(false);
    }
  }, []);

  useEffect(() => {
    if (isAuthLoading || !user) return;

    const timer = window.setTimeout(() => {
      void loadDashboardOverview();
    }, 0);

    return () => window.clearTimeout(timer);
  }, [user, isAuthLoading, loadDashboardOverview]);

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

  const totalFiles = projects.reduce(
    (total, project) => total + project._count.files,
    0,
  );

  const totalSnapshots = projects.reduce(
    (total, project) => total + project._count.snapshots,
    0,
  );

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
      await createProjectRequest({
        name,
        description: description.trim() || null,
      });

      setProjectName("");
      setDescription("");
      setShowCreateForm(false);
      await loadProjects();
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : "Unable to create the project. Please try again.",
      );
    } finally {
      setIsCreating(false);
    }
  }

  if (isAuthLoading || !user) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-background">
        <div className="flex flex-col items-center gap-3">
          <div className="h-9 w-9 animate-spin rounded-full border-2 border-primary/20 border-t-primary" />
          <p className="text-sm text-muted">Loading your workspace...</p>
        </div>
      </main>
    );
  }

  return (
    <AppShell
      title="Developer Workspace"
      subtitle="Your AI-powered development hub"
      projectCount={projects.length}
      actions={
        <Button
          size="sm"
          onClick={() => {
            setError("");
            setShowCreateForm((current) => !current);
          }}
        >
          <span className="mr-1">+</span>
          <span className="hidden sm:inline">New Project</span>
          <span className="sm:hidden">Create</span>
        </Button>
      }
    >
      {/* WELCOME */}
      <section className="relative overflow-hidden rounded-3xl border border-border bg-surface p-6 sm:p-9">
        <div className="pointer-events-none absolute -right-20 -top-32 h-80 w-80 rounded-full bg-primary/10 blur-[90px]" />
        <div className="pointer-events-none absolute -bottom-36 right-1/3 h-64 w-64 rounded-full bg-violet-500/10 blur-[90px]" />

        <div className="relative flex flex-col justify-between gap-7 md:flex-row md:items-center">
          <div className="max-w-2xl">
            <div className="inline-flex items-center gap-2 rounded-full border border-primary/20 bg-primary/10 px-3 py-1.5 text-xs font-medium text-primary">
              <span className="h-1.5 w-1.5 rounded-full bg-primary" />
              Your workspace is ready
            </div>

            <h1 className="mt-5 text-3xl font-bold tracking-tight sm:text-4xl lg:text-[42px]">
              Welcome back,
              <br />
              <span className="text-gradient">
                {user.name?.trim() || user.email.split("@")[0]}
              </span>
            </h1>

            <p className="mt-4 max-w-lg text-sm leading-7 text-muted sm:text-base">
              Build smarter, understand your code better, and discover issues
              before they become problems.
            </p>
          </div>

          <div className="relative flex shrink-0 flex-col gap-3 sm:flex-row md:flex-col">
            <Button size="lg" onClick={() => setShowCreateForm(true)}>
              <Icon name="plus" size={18} />
              Create project
            </Button>

            <Link
              href="/projects"
              className="inline-flex h-11 items-center justify-center gap-2 rounded-xl border border-border px-5 text-sm font-medium transition-colors hover:bg-surface-elevated"
            >
              View projects <Icon name="arrow" size={16} />
            </Link>
          </div>
        </div>
      </section>

      {/* PROJECT CREATION ERROR */}
      {error && (
        <div
          role="alert"
          className="mt-6 flex items-center justify-between gap-4 rounded-xl border border-danger/30 bg-danger/10 p-4 text-sm text-danger"
        >
          <span>{error}</span>
          <button
            type="button"
            onClick={() => setError("")}
            aria-label="Dismiss error"
          >
            ✕
          </button>
        </div>
      )}

      {/* ANALYTICS */}
      <DashboardStats
        totalProjects={projects.length}
        totalFiles={totalFiles}
        totalSnapshots={totalSnapshots}
        totalReviews={dashboardOverview?.stats.totalReviews ?? 0}
        successfulReviews={dashboardOverview?.stats.successfulReviews ?? 0}
        partialReviews={dashboardOverview?.stats.partialReviews ?? 0}
        failedReviews={dashboardOverview?.stats.failedReviews ?? 0}
        isLoading={isLoading || isDashboardLoading}
      />

      {dashboardOverview && <DashboardInsights overview={dashboardOverview} />}

      {/* CREATE PROJECT */}
      {showCreateForm && (
        <section className="mt-8 rounded-2xl border border-primary/30 bg-surface p-6 shadow-lg shadow-primary/5 sm:p-8">
          <div className="flex items-start justify-between gap-4">
            <div>
              <div className="flex items-center gap-2 text-primary">
                <Icon name="plus" size={19} />
                <span className="text-xs font-semibold uppercase tracking-wider">
                  New workspace
                </span>
              </div>

              <h2 className="mt-3 text-xl font-bold">Create a project</h2>

              <p className="mt-1 text-sm text-muted">
                Organize your codebase and start AI-powered reviews.
              </p>
            </div>

            <button
              type="button"
              onClick={() => setShowCreateForm(false)}
              disabled={isCreating}
              className="rounded-lg p-2 text-muted hover:bg-surface-elevated hover:text-foreground"
              aria-label="Close form"
            >
              ✕
            </button>
          </div>

          <form onSubmit={handleCreateProject} className="mt-6 space-y-5">
            <Input
              label="Project name"
              placeholder="e.g. My Next.js Application"
              value={projectName}
              onChange={(event) => setProjectName(event.target.value)}
              maxLength={120}
              required
              autoFocus
            />

            <div className="space-y-1.5">
              <label
                htmlFor="project-description"
                className="block text-sm font-medium"
              >
                Description
              </label>

              <textarea
                id="project-description"
                value={description}
                onChange={(event) => setDescription(event.target.value)}
                placeholder="Describe what your project does..."
                maxLength={500}
                rows={3}
                className="w-full resize-y rounded-xl border border-border bg-surface-elevated px-4 py-3 text-sm text-foreground outline-none transition-all placeholder:text-muted focus:border-primary focus:ring-2 focus:ring-primary/15"
              />
            </div>

            <div className="flex flex-wrap gap-3">
              <Button type="submit" disabled={isCreating}>
                {isCreating ? "Creating project..." : "Create project"}
              </Button>

              <Button
                type="button"
                variant="outline"
                onClick={() => setShowCreateForm(false)}
                disabled={isCreating}
              >
                Cancel
              </Button>
            </div>
          </form>
        </section>
      )}

      {/* PROJECTS */}
      <section id="projects" className="mt-11 scroll-mt-28">
        <div className="flex flex-col justify-between gap-5 xl:flex-row xl:items-end">
          <div>
            <div className="flex items-center gap-3">
              <h2 className="text-xl font-bold tracking-tight">
                Your projects
              </h2>

              <span className="rounded-lg bg-primary/10 px-2.5 py-1 text-xs font-semibold text-primary">
                {projects.length}
              </span>
            </div>

            <p className="mt-2 text-sm text-muted">
              Manage and explore your codebases.
            </p>
          </div>

          <div className="flex flex-col gap-3 sm:flex-row">
            <div className="relative flex-1 sm:w-72">
              <div className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted">
                <Icon name="search" size={17} />
              </div>

              <input
                aria-label="Search projects"
                placeholder="Search your projects..."
                value={searchQuery}
                onChange={(event) => setSearchQuery(event.target.value)}
                className="h-11 w-full rounded-xl border border-border bg-surface pl-10 pr-4 text-sm outline-none transition-all placeholder:text-muted focus:border-primary focus:ring-2 focus:ring-primary/15"
              />
            </div>

            <select
              aria-label="Sort projects"
              value={sortBy}
              onChange={(event) =>
                setSortBy(event.target.value as ProjectSortOption)
              }
              className="h-11 rounded-xl border border-border bg-surface px-4 text-sm outline-none focus:border-primary"
            >
              <option value="updated">Recently updated</option>
              <option value="created">Recently created</option>
              <option value="name">Name (A–Z)</option>
            </select>
          </div>
        </div>

        {/* LOADING */}
        {isLoading ? (
          <div className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {[1, 2, 3].map((item) => (
              <div
                key={item}
                className="h-56 animate-pulse rounded-2xl border border-border bg-surface"
              />
            ))}
          </div>
        ) : loadError ? (
          <div
            role="alert"
            className="mt-6 rounded-2xl border border-danger/30 bg-danger/5 px-6 py-12 text-center"
          >
            <h3 className="text-lg font-semibold">Unable to load projects</h3>
            <p className="mx-auto mt-2 max-w-md text-sm text-muted">
              {loadError}
            </p>
            <Button className="mt-5" onClick={() => void loadProjects()}>
              Try again
            </Button>
          </div>
        ) : projects.length === 0 ? (
          <div className="mt-6 rounded-3xl border border-dashed border-border bg-surface px-6 py-16 text-center">
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-primary/10 text-primary">
              <Icon name="code" size={30} />
            </div>

            <h3 className="mt-6 text-xl font-bold">
              Your workspace starts here
            </h3>

            <p className="mx-auto mt-3 max-w-md text-sm leading-6 text-muted">
              Create your first project to organize your code and unlock
              AI-powered code analysis.
            </p>

            <Button className="mt-7" onClick={() => setShowCreateForm(true)}>
              <Icon name="plus" size={17} />
              Create your first project
            </Button>
          </div>
        ) : filteredProjects.length === 0 ? (
          <div className="mt-6 rounded-2xl border border-border bg-surface px-6 py-14 text-center">
            <Icon name="search" size={28} />
            <h3 className="mt-4 text-lg font-semibold">No matching projects</h3>
            <p className="mt-2 text-sm text-muted">Try another search term.</p>
            <Button
              variant="outline"
              className="mt-5"
              onClick={() => setSearchQuery("")}
            >
              Clear search
            </Button>
          </div>
        ) : (
          <div className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {filteredProjects.map((project) => (
              <ProjectCard key={project.id} project={project} />
            ))}
          </div>
        )}
      </section>

      {/* FOOTER */}
      <footer className="mt-16 flex flex-col justify-between gap-3 border-t border-border py-6 text-xs text-muted sm:flex-row sm:items-center">
        <p>© {new Date().getFullYear()} CodeSage AI. Built for developers.</p>

        <p className="flex items-center gap-2">
          <span className="h-1.5 w-1.5 rounded-full bg-success" />
          Workspace connected
        </p>
      </footer>
    </AppShell>
  );
}
