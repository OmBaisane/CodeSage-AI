"use client";

import { AiAssistant } from "@/components/projects/ai-assistant";

interface Props {
  active: boolean;
  projectId: string;
  projectName: string;
}

export function WorkspaceAssistantSection({
  active,
  projectId,
  projectName,
}: Props) {
  return (
    <div className={active ? "mt-6" : "hidden"}>
      <AiAssistant projectId={projectId} projectName={projectName} />
    </div>
  );
}
