import { useRouter } from "next/navigation";
import type { Project } from "@/lib/projects";
import { DashboardIcon } from "@/components/dashboard/dashboard-icon";

type ProjectCardProps = {
  project: Project;
};

function formatDate(date: string) {
  return new Intl.DateTimeFormat("en", {
    month: "short",
    day: "numeric",
    year: "numeric",
  }).format(new Date(date));
}

export function ProjectCard({ project }: ProjectCardProps) {
  const router = useRouter();

  return (
    <article className="group flex min-w-0 flex-col rounded-2xl border border-border bg-surface p-5 transition-all duration-300 hover:-translate-y-1 hover:border-primary/40 hover:shadow-xl hover:shadow-primary/5 sm:p-6">
      <div className="flex items-start justify-between gap-3">
        <div className="flex h-12 w-12 items-center justify-center rounded-xl border border-primary/15 bg-primary/10 text-primary transition-colors group-hover:bg-primary group-hover:text-white">
          <DashboardIcon name="code" size={23} />
        </div>

        <span className="rounded-lg border border-success/20 bg-success/10 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider text-success">
          Project
        </span>
      </div>

      <h3 className="mt-6 truncate text-lg font-bold tracking-tight">
        {project.name}
      </h3>

      <p className="mt-2 line-clamp-2 min-h-10 text-sm leading-5 text-muted">
        {project.description || "No description provided."}
      </p>

      <div className="mt-6 flex items-center gap-5 border-t border-border pt-5">
        <div className="flex items-center gap-2 text-xs text-muted">
          <DashboardIcon name="files" size={15} />
          {project._count.files} files
        </div>

        <div className="flex items-center gap-2 text-xs text-muted">
          <DashboardIcon name="layers" size={15} />
          {project._count.snapshots} snapshots
        </div>
      </div>

      <div className="mt-5 flex items-center justify-between gap-3">
        <div className="flex items-center gap-1.5 text-[11px] text-muted">
          <DashboardIcon name="clock" size={13} />
          {formatDate(project.updatedAt)}
        </div>

        <button
          type="button"
          onClick={() => router.push(`/projects/${project.id}`)}
          className="inline-flex items-center gap-2 rounded-lg bg-primary/10 px-3 py-2 text-xs font-semibold text-primary transition-all hover:bg-primary hover:text-white"
        >
          Open project
          <DashboardIcon name="arrow" size={14} />
        </button>
      </div>
    </article>
  );
}
