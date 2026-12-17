"use client";

import type { FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";

interface WorkspacePasteFormProps {
  show: boolean;
  newPath: string;
  newContent: string;
  onPathChange: (value: string) => void;
  onContentChange: (value: string) => void;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
}

export function WorkspacePasteForm({
  show,
  newPath,
  newContent,
  onPathChange,
  onContentChange,
  onSubmit,
}: WorkspacePasteFormProps) {
  if (!show) return null;

  return (
    <Card className="mt-6" padding="lg">
      <h2 className="font-semibold">Add code</h2>

      <form onSubmit={onSubmit} className="mt-4 space-y-3">
        <input
          value={newPath}
          onChange={(event) => onPathChange(event.target.value)}
          placeholder="src/index.ts"
          maxLength={500}
          required
          className="w-full rounded-lg border border-border bg-surface px-3 py-2 text-sm"
        />

        <textarea
          value={newContent}
          onChange={(event) => onContentChange(event.target.value)}
          placeholder="Paste your code here..."
          rows={8}
          maxLength={1_000_000}
          required
          className="w-full rounded-lg border border-border bg-surface px-3 py-2 font-mono text-sm"
        />

        <Button type="submit">Add file</Button>
      </form>
    </Card>
  );
}
