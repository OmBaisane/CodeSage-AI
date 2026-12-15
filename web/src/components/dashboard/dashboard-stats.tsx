import { DashboardIcon } from "@/components/dashboard/dashboard-icon";

type DashboardStatsProps = {
  totalProjects: number;
  totalFiles: number;
  totalSnapshots: number;
  isLoading: boolean;
};

export function DashboardStats({
  totalProjects,
  totalFiles,
  totalSnapshots,
  isLoading,
}: DashboardStatsProps) {
  const stats = [
    {
      label: "Total projects",
      value: totalProjects,
      icon: "folder",
      description: "Your managed codebases",
    },
    {
      label: "Total files",
      value: totalFiles,
      icon: "files",
      description: "Files across all projects",
    },
    {
      label: "Project snapshots",
      value: totalSnapshots,
      icon: "layers",
      description: "Saved review snapshots",
    },
  ] as const;

  return (
    <section className="mt-9">
      <div className="mb-5 flex items-center justify-between">
        <div>
          <h2 className="text-lg font-bold tracking-tight">
            Workspace overview
          </h2>
          <p className="mt-1 text-xs text-muted">
            A snapshot of your development workspace
          </p>
        </div>

        <span className="rounded-full border border-border bg-surface px-3 py-1 text-xs font-medium text-muted">
          Live workspace data
        </span>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {stats.map((stat) => (
          <div
            key={stat.label}
            className="interactive-card rounded-2xl border border-border bg-surface p-5 sm:p-6"
          >
            <div className="flex items-start justify-between">
              <div>
                <p className="text-sm font-medium text-muted">{stat.label}</p>
                <p className="mt-3 text-3xl font-bold tracking-tight">
                  {isLoading ? "—" : stat.value}
                </p>
              </div>

              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-primary/10 text-primary">
                <DashboardIcon name={stat.icon} size={21} />
              </div>
            </div>

            <p className="mt-4 text-xs text-muted">{stat.description}</p>
          </div>
        ))}
      </div>
    </section>
  );
}
