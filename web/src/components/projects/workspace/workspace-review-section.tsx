"use client";

import type { ComponentProps } from "react";
import { ReviewPanel } from "@/components/reviews/review-panel";

type ReviewProps = ComponentProps<typeof ReviewPanel>;

interface Props {
  active: boolean;
  reviewProps: ReviewProps;
}

export function WorkspaceReviewSection({ active, reviewProps }: Props) {
  return (
    <div className={active ? "mt-6" : "hidden"}>
      <ReviewPanel {...reviewProps} />
    </div>
  );
}
