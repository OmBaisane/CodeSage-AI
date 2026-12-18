"use client";

import { ReviewHistory } from "@/components/reviews/review-history";

interface Props {
  active: boolean;
  projectId: string;
  refreshKey: string;
}

export function WorkspaceHistorySection({
  active,
  projectId,
  refreshKey,
}: Props) {
  return (
    <div className={active ? "mt-6" : "hidden"}>
      <ReviewHistory projectId={projectId} refreshKey={refreshKey} />
    </div>
  );
}
