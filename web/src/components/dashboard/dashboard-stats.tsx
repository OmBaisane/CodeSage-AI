import {
  FolderKanban,
  Files,
  Sparkles,
  CircleCheck,
  CircleX,
  Layers3,
} from "lucide-react";

type DashboardStatsProps = {
  totalProjects: number;
  totalFiles: number;
  totalSnapshots: number;
  totalReviews: number;
  successfulReviews: number;
  partialReviews: number;
  failedReviews: number;
  isLoading: boolean;
};

export function DashboardStats({
  totalProjects,
  totalFiles,
  totalSnapshots,
  totalReviews,
  successfulReviews,
  partialReviews,
  failedReviews,
  isLoading,
}: DashboardStatsProps) {
  const stats = [
    {
      label: "Total projects",
      value: totalProjects,
      description: "Your managed codebases",
      icon: FolderKanban,
      accent: "text-primary bg-primary/10",
    },
    {
      label: "Total files",
      value: totalFiles,
      description: "Files across your projects",
      icon: Files,
      accent: "text-blue-400 bg-blue-400/10",
    },
    {
      label: "AI reviews",
      value: totalReviews,
      description: "Total completed analyses",
      icon: Sparkles,
      accent: "text-violet-400 bg-violet-400/10",
    },
    {
      label: "Successful reviews",
      value: successfulReviews,
      description: "Fully completed reviews",
      icon: CircleCheck,
      accent: "text-success bg-success/10",
    },
    {
      label: "Partial reviews",
      value: partialReviews,
      description: "Reviews needing attention",
      icon: Layers3,
      accent: "text-warning bg-warning/10",
    },
    {
      label: "Failed reviews",
      value: failedReviews,
      description: "Unsuccessful review jobs",
      icon: CircleX,
      accent: "text-danger bg-danger/10",
    },
  ];

  return (
    <section className="mt-9">
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold tracking-tight">
            Workspace intelligence
          </h2>
          <p className="mt-1 text-xs text-muted">
            Real-time insights from your projects and AI reviews
          </p>
        </div>

        <span className="rounded-full border border-border bg-surface px-3 py-1 text-xs font-medium text-muted">
          Live workspace data
        </span>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {stats.map((stat) => {
          const Icon = stat.icon;

          return (
            <div
              key={stat.label}
              className="interactive-card rounded-2xl border border-border bg-surface p-5 sm:p-6"
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-sm font-medium text-muted">{stat.label}</p>
                  <p className="mt-3 text-3xl font-bold tracking-tight">
                    {isLoading ? "—" : stat.value.toLocaleString()}
                  </p>
                </div>

                <div
                  className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${stat.accent}`}
                >
                  <Icon size={21} />
                </div>
              </div>

              <p className="mt-4 text-xs text-muted">{stat.description}</p>
            </div>
          );
        })}
      </div>

      <div className="mt-4 flex flex-wrap gap-3 rounded-xl border border-border bg-surface p-4 text-xs text-muted">
        <span>
          Project snapshots:{" "}
          <strong className="text-foreground">
            {isLoading ? "—" : totalSnapshots}
          </strong>
        </span>
      </div>
    </section>
  );
}
