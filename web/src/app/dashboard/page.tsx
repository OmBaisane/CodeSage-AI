"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ApiError } from "@/lib/api";
import {
  createProject as createProjectRequest,
  listProjects,
  type Project,
} from "@/lib/projects";
import { useAuth } from "@/components/auth-provider";
import { Container } from "@/components/layout/container";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { ThemeToggle } from "@/components/theme-toggle";

export default function DashboardPage() {
  const router = useRouter();
  const { user, isLoading: isAuthLoading, logout } = useAuth();

  const [projects, setProjects] = useState<Project[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isCreating, setIsCreating] = useState(false);
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [projectName, setProjectName] = useState("");
  const [description, setDescription] = useState("");
  const [error, setError] = useState("");
  const [isLoggingOut, setIsLoggingOut] = useState(false);

  const loadProjects = useCallback(async () => {
    setError("");
    setIsLoading(true);

    try {
      const result = await listProjects();
      setProjects(result);
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : "Unable to load your projects. Please try again.",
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

    let isActive = true;

    listProjects()
      .then((result) => {
        if (isActive) {
          setProjects(result);
        }
      })
      .catch((err: unknown) => {
        if (isActive) {
          setError(
            err instanceof ApiError
              ? err.message
              : "Unable to load your projects. Please try again.",
          );
        }
      })
      .finally(() => {
        if (isActive) {
          setIsLoading(false);
        }
      });

    return () => {
      isActive = false;
    };
  }, [user, isAuthLoading, router]);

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

  async function handleLogout() {
    setIsLoggingOut(true);

    try {
      await logout();
      router.replace("/");
    } catch {
      setError("Unable to log out. Please try again.");
      setIsLoggingOut(false);
    }
  }

  if (isAuthLoading || !user) {
    return (
      <main className="flex min-h-screen items-center justify-center">
        <p className="text-sm text-muted">Loading your workspace...</p>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-background">
      <header className="border-b border-border bg-surface">
        <Container>
          <div className="flex min-h-16 items-center justify-between gap-4">
            <Link href="/" className="text-xl font-bold tracking-tight">
              CodeSage <span className="text-primary">AI</span>
            </Link>

            <div className="flex items-center gap-3">
              <span className="hidden text-sm text-muted sm:block">
                {user.email}
              </span>

              <ThemeToggle />

              <Button
                variant="outline"
                size="sm"
                onClick={handleLogout}
                disabled={isLoggingOut}
              >
                {isLoggingOut ? "Signing out..." : "Sign out"}
              </Button>
            </div>
          </div>
        </Container>
      </header>

      <Container>
        <section className="py-10 sm:py-14">
          <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
            <div>
              <Badge variant="primary">Developer workspace</Badge>

              <h1 className="mt-4 text-3xl font-bold tracking-tight sm:text-4xl">
                Your Projects
              </h1>

              <p className="mt-2 text-sm text-muted sm:text-base">
                Manage your codebases and get ready for AI-powered code reviews.
              </p>
            </div>

            <Button
              onClick={() => {
                setError("");
                setShowCreateForm((current) => !current);
              }}
            >
              {showCreateForm ? "Close" : "+ New Project"}
            </Button>
          </div>

          {error && (
            <div
              role="alert"
              className="mt-6 rounded-lg border border-danger/30 bg-danger/10 p-4 text-sm text-danger"
            >
              {error}
            </div>
          )}

          {showCreateForm && (
            <Card className="mt-8" padding="lg">
              <h2 className="text-lg font-semibold">Create a new project</h2>

              <p className="mt-1 text-sm text-muted">
                Give your codebase a name and an optional description.
              </p>

              <form onSubmit={handleCreateProject} className="mt-5 space-y-4">
                <Input
                  label="Project name"
                  placeholder="e.g. My Next.js App"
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
                    placeholder="What is this project about? (Optional)"
                    maxLength={500}
                    rows={3}
                    className="w-full resize-y rounded-lg border border-border bg-surface-elevated px-3 py-2 text-sm text-foreground outline-none transition-colors placeholder:text-muted focus:border-primary focus:ring-2 focus:ring-primary/15"
                  />
                </div>

                <div className="flex flex-wrap gap-3">
                  <Button type="submit" disabled={isCreating}>
                    {isCreating ? "Creating..." : "Create Project"}
                  </Button>

                  <Button
                    type="button"
                    variant="ghost"
                    onClick={() => setShowCreateForm(false)}
                    disabled={isCreating}
                  >
                    Cancel
                  </Button>
                </div>
              </form>
            </Card>
          )}

          <div className="mt-10 flex items-center justify-between">
            <h2 className="text-lg font-semibold">All Projects</h2>

            <span className="text-sm text-muted">
              {projects.length} {projects.length === 1 ? "project" : "projects"}
            </span>
          </div>

          {isLoading ? (
            <div className="py-16 text-center">
              <p className="text-sm text-muted">Loading projects...</p>
            </div>
          ) : projects.length === 0 ? (
            <Card className="mt-5 px-6 py-16 text-center">
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-primary/10 text-2xl text-primary">
                {"</>"}
              </div>

              <h3 className="mt-5 text-lg font-semibold">No projects yet</h3>

              <p className="mx-auto mt-2 max-w-md text-sm text-muted">
                Create your first project to start organizing your code and
                preparing it for AI-powered analysis.
              </p>

              <Button className="mt-6" onClick={() => setShowCreateForm(true)}>
                Create your first project
              </Button>
            </Card>
          ) : (
            <div className="mt-5 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {projects.map((project) => (
                <Card
                  key={project.id}
                  className="flex flex-col transition-colors hover:border-primary/40"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10 font-mono text-lg text-primary">
                      {"</>"}
                    </div>

                    <Badge variant="success">Active</Badge>
                  </div>

                  <h3 className="mt-5 truncate text-lg font-semibold">
                    {project.name}
                  </h3>

                  <p className="mt-2 line-clamp-2 min-h-10 text-sm text-muted">
                    {project.description || "No description provided."}
                  </p>

                  <div className="mt-5 flex items-center gap-4 border-t border-border pt-4 text-xs text-muted">
                    <span>{project._count.files} files</span>
                    <span>{project._count.snapshots} snapshots</span>
                  </div>

                  <div className="mt-4 flex items-center justify-between">
                    <span className="text-xs text-muted">
                      Updated {new Date(project.updatedAt).toLocaleDateString()}
                    </span>

                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => router.push(`/projects/${project.id}`)}
                    >
                      Open Project
                    </Button>
                  </div>
                </Card>
              ))}
            </div>
          )}
        </section>
      </Container>
    </main>
  );
}
