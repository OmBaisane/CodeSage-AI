"use client";

import { useState } from "react";
import {
  Check,
  ChevronDown,
  ChevronUp,
  LoaderCircle,
  WandSparkles,
  X,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ApiError } from "@/lib/api";
import {
  applyFixProposal,
  createFixProposal,
  getLatestFixProposal,
  rejectFixProposal,
  type FixProposal,
  type ProjectFileContent,
} from "@/lib/projects";

interface FixAssistantProps {
  projectId: string;
  reviewId: string;
  findingId: string;
  hasUnsavedChanges: boolean;
  onApplied: (file: ProjectFileContent) => void;
}

export function FixAssistant({
  projectId,
  reviewId,
  findingId,
  hasUnsavedChanges,
  onApplied,
}: FixAssistantProps) {
  const [proposal, setProposal] = useState<FixProposal | null>(null);
  const [expanded, setExpanded] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  async function generate() {
    setBusy(true);
    setError("");
    setMessage("");

    try {
      const saved = await getLatestFixProposal(projectId, reviewId, findingId);
      if (saved) {
        setProposal(saved);
        setExpanded(true);
        return;
      }

      const next = await createFixProposal(projectId, reviewId, findingId);
      setProposal(next);
      setExpanded(true);
    } catch (err) {
      setError(
        err instanceof ApiError ? err.message : "Unable to generate an AI fix.",
      );
    } finally {
      setBusy(false);
    }
  }

  async function generateAnother() {
    setBusy(true);
    setError("");
    setMessage("");

    try {
      const next = await createFixProposal(projectId, reviewId, findingId);
      setProposal(next);
      setExpanded(true);
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : "Unable to generate another AI fix.",
      );
    } finally {
      setBusy(false);
    }
  }

  async function apply() {
    if (!proposal || hasUnsavedChanges) return;

    setBusy(true);
    setError("");

    try {
      const result = await applyFixProposal(projectId, proposal.id);
      setProposal({
        ...proposal,
        status: "APPLIED",
        appliedAt: new Date().toISOString(),
      });
      setConfirming(false);
      setMessage(result.message);
      onApplied(result.file);
    } catch (err) {
      if (err instanceof ApiError && err.status === 409) {
        setProposal({ ...proposal, status: "STALE" });
      }
      setError(
        err instanceof ApiError ? err.message : "Unable to apply this fix.",
      );
    } finally {
      setBusy(false);
    }
  }

  async function reject() {
    if (!proposal) return;

    setBusy(true);
    setError("");

    try {
      await rejectFixProposal(projectId, proposal.id);
      setProposal({ ...proposal, status: "REJECTED" });
      setConfirming(false);
    } catch (err) {
      if (err instanceof ApiError && err.status === 409) {
        setProposal({ ...proposal, status: "STALE" });
      }
      setError(
        err instanceof ApiError
          ? err.message
          : "Unable to reject this proposal.",
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="mt-4 rounded-xl border border-primary/20 bg-primary/5 p-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-sm font-semibold">AI Fix Assistant</p>
          <p className="mt-1 text-xs text-muted">
            Generate a complete-file proposal. Nothing changes until you approve
            it.
          </p>
        </div>

        {!proposal && (
          <Button size="sm" onClick={() => void generate()} disabled={busy}>
            <WandSparkles className="mr-2 size-4" />
            {busy ? "Preparing..." : "Fix with AI"}
          </Button>
        )}

        {proposal && (
          <Button
            size="sm"
            variant="outline"
            onClick={() => setExpanded((value) => !value)}
          >
            {expanded ? (
              <ChevronUp className="size-4" />
            ) : (
              <ChevronDown className="size-4" />
            )}
            {expanded ? "Hide proposal" : "View proposal"}
          </Button>
        )}
      </div>

      {error && (
        <p role="alert" className="mt-3 text-sm text-danger">
          {error}
        </p>
      )}
      {message && (
        <p role="status" className="mt-3 text-sm text-success">
          {message}
        </p>
      )}

      {proposal && expanded && (
        <div className="mt-4 space-y-4">
          <div className="flex flex-wrap items-center gap-2">
            <Badge
              variant={
                proposal.status === "APPLIED"
                  ? "success"
                  : proposal.status === "PENDING"
                    ? "warning"
                    : "default"
              }
            >
              {proposal.status}
            </Badge>
            <span className="text-xs text-muted">{proposal.filePath}</span>
          </div>

          {proposal.status === "REJECTED" && (
            <Button
              size="sm"
              onClick={() => void generateAnother()}
              disabled={busy}
            >
              <WandSparkles className="mr-2 size-4" />
              Generate another proposal
            </Button>
          )}

          <section>
            <h5 className="text-xs font-bold uppercase tracking-wide text-muted">
              Why it matters
            </h5>
            <p className="mt-2 whitespace-pre-wrap text-sm leading-6">
              {proposal.explanation}
            </p>
          </section>

          <section>
            <h5 className="text-xs font-bold uppercase tracking-wide text-muted">
              Potential impact
            </h5>
            <p className="mt-2 whitespace-pre-wrap text-sm leading-6">
              {proposal.impact}
            </p>
          </section>

          <section>
            <h5 className="text-xs font-bold uppercase tracking-wide text-muted">
              Fix instructions
            </h5>
            <p className="mt-2 whitespace-pre-wrap text-sm leading-6">
              {proposal.instructions}
            </p>
          </section>

          <section>
            <h5 className="text-xs font-bold uppercase tracking-wide text-muted">
              Change summary
            </h5>
            <p className="mt-2 whitespace-pre-wrap text-sm leading-6">
              {proposal.changeSummary}
            </p>
          </section>

          <div className="grid min-w-0 gap-3 xl:grid-cols-2">
            <section className="min-w-0">
              <h5 className="text-xs font-bold uppercase tracking-wide text-muted">
                Before
              </h5>
              <pre className="mt-2 max-h-80 overflow-auto whitespace-pre-wrap wrap-break-word rounded-lg bg-surface p-3 font-mono text-xs leading-5">
                {proposal.originalContent}
              </pre>
            </section>
            <section className="min-w-0">
              <h5 className="text-xs font-bold uppercase tracking-wide text-muted">
                After
              </h5>
              <pre className="mt-2 max-h-80 overflow-auto whitespace-pre-wrap wrap-break-word rounded-lg bg-surface p-3 font-mono text-xs leading-5">
                {proposal.proposedContent}
              </pre>
            </section>
          </div>

          {proposal.status === "PENDING" && (
            <div className="rounded-lg border border-border bg-surface p-3">
              {hasUnsavedChanges && (
                <p className="mb-3 text-sm text-warning">
                  Save or discard your unsaved editor changes before applying
                  this fix.
                </p>
              )}

              {!confirming ? (
                <div className="flex flex-wrap gap-2">
                  <Button
                    size="sm"
                    onClick={() => setConfirming(true)}
                    disabled={hasUnsavedChanges || busy}
                  >
                    <Check className="mr-2 size-4" />
                    Apply fix
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => void reject()}
                    disabled={busy}
                  >
                    <X className="mr-2 size-4" />
                    Reject
                  </Button>
                </div>
              ) : (
                <div>
                  <p className="text-sm font-semibold">
                    Apply this complete-file replacement?
                  </p>
                  <p className="mt-1 text-xs text-muted">
                    The server will verify the original SHA-256 hash and apply
                    atomically. If the file changed, the operation will be
                    blocked.
                  </p>
                  <div className="mt-3 flex flex-wrap gap-2">
                    <Button
                      size="sm"
                      onClick={() => void apply()}
                      disabled={busy}
                    >
                      {busy && (
                        <LoaderCircle className="mr-2 size-4 animate-spin" />
                      )}
                      Confirm apply
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => setConfirming(false)}
                      disabled={busy}
                    >
                      Cancel
                    </Button>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
