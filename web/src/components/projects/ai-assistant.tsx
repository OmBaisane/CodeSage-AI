"use client";

import { useCallback, useEffect, useRef, useState } from "react";

import { ApiError } from "@/lib/api";

import {
  createAiConversation,
  getAiConversationMessages,
  listAiConversations,
  sendAiMessage,
  type AiConversation,
  type AiMessage,
} from "@/lib/projects";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";

interface AiAssistantProps {
  projectId: string;
  projectName: string;
}

export function AiAssistant({ projectId, projectName }: AiAssistantProps) {
  const [conversations, setConversations] = useState<AiConversation[]>([]);
  const [selectedConversation, setSelectedConversation] =
    useState<AiConversation | null>(null);

  const [messages, setMessages] = useState<AiMessage[]>([]);
  const [input, setInput] = useState("");

  const [isLoading, setIsLoading] = useState(true);
  const [isCreating, setIsCreating] = useState(false);
  const [isSending, setIsSending] = useState(false);
  const [error, setError] = useState("");

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const loadConversations = useCallback(async () => {
    const result = await listAiConversations(projectId);
    setConversations(result);
    return result;
  }, [projectId]);

  const loadMessages = useCallback(
    async (conversationId: string) => {
      const result = await getAiConversationMessages(projectId, conversationId);

      setMessages(result);
    },
    [projectId],
  );

  useEffect(() => {
    let active = true;

    async function initialize() {
      setIsLoading(true);
      setError("");

      try {
        const result = await listAiConversations(projectId);

        if (!active) return;

        setConversations(result);

        if (result.length > 0) {
          const latest = result[0];

          setSelectedConversation(latest);

          const history = await getAiConversationMessages(projectId, latest.id);

          if (!active) return;

          setMessages(history);
        }
      } catch (err) {
        if (!active) return;

        setError(
          err instanceof ApiError
            ? err.message
            : "Unable to load AI conversations.",
        );
      } finally {
        if (active) {
          setIsLoading(false);
        }
      }
    }

    void initialize();

    return () => {
      active = false;
    };
  }, [projectId]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({
      behavior: "smooth",
      block: "end",
    });
  }, [messages, isSending]);

  async function handleNewConversation() {
    if (isCreating || isSending) return;

    setIsCreating(true);
    setError("");

    try {
      const conversation = await createAiConversation(projectId);

      setConversations((current) => [
        conversation,
        ...current.filter((item) => item.id !== conversation.id),
      ]);

      setSelectedConversation(conversation);
      setMessages([]);
      setInput("");

      textareaRef.current?.focus();
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : "Unable to create a conversation.",
      );
    } finally {
      setIsCreating(false);
    }
  }

  async function handleSelectConversation(conversation: AiConversation) {
    if (isSending || isCreating) return;

    setSelectedConversation(conversation);
    setMessages([]);
    setError("");
    setIsLoading(true);

    try {
      await loadMessages(conversation.id);
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : "Unable to load conversation messages.",
      );
    } finally {
      setIsLoading(false);
    }
  }

  async function handleSendMessage(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const content = input.trim();

    if (!content || isSending || isCreating) return;

    setError("");
    setIsSending(true);

    let conversation = selectedConversation;

    try {
      if (!conversation) {
        conversation = await createAiConversation(projectId);

        setSelectedConversation(conversation);

        setConversations((current) => [conversation!, ...current]);
      }

      setInput("");

      const result = await sendAiMessage(projectId, conversation.id, {
        content,
      });

      setMessages((current) => [
        ...current,
        result.userMessage,
        result.assistantMessage,
      ]);

      const updatedConversations = await loadConversations();

      const updated = updatedConversations.find(
        (item) => item.id === conversation!.id,
      );

      if (updated) {
        setSelectedConversation(updated);
      }
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : "Unable to generate an AI response.",
      );

      if (conversation) {
        try {
          await loadMessages(conversation.id);
        } catch {
          // Preserve the original request error.
        }
      }
    } finally {
      setIsSending(false);
      textareaRef.current?.focus();
    }
  }

  function handleKeyDown(event: React.KeyboardEvent<HTMLTextAreaElement>) {
    if (event.key === "Enter" && !event.shiftKey) {
      event.preventDefault();

      if (!isSending && input.trim()) {
        event.currentTarget.form?.requestSubmit();
      }
    }
  }

  return (
    <Card className="mt-8 min-w-0 overflow-hidden" padding="lg">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-xl font-bold">AI Project Assistant</h2>
            <Badge variant="primary">AI Powered</Badge>
          </div>

          <p className="mt-1 text-sm text-muted">
            Discuss, understand and improve your project with AI.
          </p>
        </div>

        <Button
          onClick={() => void handleNewConversation()}
          disabled={isCreating || isSending}
        >
          {isCreating ? "Creating..." : "+ New Chat"}
        </Button>
      </div>

      <div className="mt-6 grid min-w-0 grid-cols-1 gap-4 lg:grid-cols-[250px_minmax(0,1fr)]">
        {/* CONVERSATION SIDEBAR */}

        <aside className="min-w-0 rounded-xl border border-border p-3">
          <h3 className="mb-3 text-sm font-semibold">Conversations</h3>

          <div className="max-h-105 space-y-2 overflow-y-auto">
            {conversations.length === 0 ? (
              <p className="rounded-lg bg-surface p-3 text-xs text-muted">
                No conversations yet. Start a new chat.
              </p>
            ) : (
              conversations.map((conversation) => (
                <button
                  key={conversation.id}
                  type="button"
                  disabled={isSending || isCreating}
                  onClick={() => void handleSelectConversation(conversation)}
                  className={`w-full rounded-lg border p-3 text-left transition-colors ${
                    selectedConversation?.id === conversation.id
                      ? "border-primary bg-primary/5"
                      : "border-transparent hover:border-border hover:bg-surface"
                  } disabled:cursor-not-allowed disabled:opacity-60`}
                >
                  <p className="truncate text-sm font-medium">
                    {conversation.title}
                  </p>

                  <p className="mt-1 text-xs text-muted">
                    {new Date(conversation.updatedAt).toLocaleDateString()}
                  </p>
                </button>
              ))
            )}
          </div>
        </aside>

        {/* CHAT PANEL */}

        <div className="flex min-w-0 flex-col overflow-hidden rounded-xl border border-border">
          <div className="flex items-center justify-between gap-3 border-b border-border p-4">
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold">
                {selectedConversation?.title ?? "New conversation"}
              </p>

              <p className="mt-1 truncate text-xs text-muted">
                Project: {projectName}
              </p>
            </div>

            <Badge variant="success">Online</Badge>
          </div>

          <div
            className="flex min-h-87.5 max-h-137.5 flex-1 flex-col gap-4 overflow-y-auto bg-surface/30 p-4"
            aria-live="polite"
          >
            {isLoading ? (
              <div className="flex flex-1 items-center justify-center">
                <p className="text-sm text-muted">Loading conversation...</p>
              </div>
            ) : messages.length === 0 ? (
              <div className="flex flex-1 flex-col items-center justify-center px-4 py-10 text-center">
                <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-primary/10 text-xl">
                  ✦
                </div>

                <h3 className="mt-4 font-semibold">
                  Hello! I&apos;m CodeSage AI.
                </h3>

                <p className="mt-2 max-w-sm text-sm leading-6 text-muted">
                  I can help you understand your code, debug errors, explain
                  architecture and suggest improvements.
                </p>

                <div className="mt-5 flex flex-wrap justify-center gap-2">
                  {[
                    "Explain my project architecture",
                    "Find potential bugs",
                    "Suggest improvements",
                  ].map((suggestion) => (
                    <button
                      key={suggestion}
                      type="button"
                      onClick={() => setInput(suggestion)}
                      className="rounded-full border border-border px-3 py-2 text-xs transition-colors hover:bg-surface"
                    >
                      {suggestion}
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              messages.map((message) => {
                const isUser = message.role === "USER";

                return (
                  <div
                    key={message.id}
                    className={`flex ${
                      isUser ? "justify-end" : "justify-start"
                    }`}
                  >
                    <div
                      className={`max-w-[90%] min-w-0 rounded-xl p-4 ${
                        isUser
                          ? "bg-primary text-white"
                          : "border border-border bg-surface"
                      }`}
                    >
                      <p className="mb-2 text-xs font-semibold opacity-75">
                        {isUser ? "You" : "CodeSage AI"}
                      </p>

                      <p className="whitespace-pre-wrap wrap-break-words text-sm leading-7">
                        {message.content}
                      </p>

                      <p className="mt-2 text-right text-[10px] opacity-60">
                        {new Date(message.createdAt).toLocaleTimeString([], {
                          hour: "2-digit",
                          minute: "2-digit",
                        })}
                      </p>
                    </div>
                  </div>
                );
              })
            )}

            {isSending && (
              <div className="flex justify-start">
                <div className="rounded-xl border border-border bg-surface p-4">
                  <p className="text-xs font-semibold text-muted">
                    CodeSage AI is thinking...
                  </p>

                  <div className="mt-3 flex gap-1">
                    <span className="h-2 w-2 animate-bounce rounded-full bg-primary" />
                    <span className="h-2 w-2 animate-bounce rounded-full bg-primary [animation-delay:150ms]" />
                    <span className="h-2 w-2 animate-bounce rounded-full bg-primary [animation-delay:300ms]" />
                  </div>
                </div>
              </div>
            )}

            <div ref={messagesEndRef} />
          </div>

          {error && (
            <div
              role="alert"
              className="border-t border-danger/20 bg-danger/10 p-3 text-sm text-danger"
            >
              {error}
            </div>
          )}

          <form
            onSubmit={(event) => void handleSendMessage(event)}
            className="border-t border-border p-3"
          >
            <div className="flex items-end gap-2">
              <textarea
                ref={textareaRef}
                value={input}
                onChange={(event) => setInput(event.target.value)}
                onKeyDown={handleKeyDown}
                placeholder="Ask anything about your project..."
                maxLength={12000}
                rows={2}
                disabled={isSending || isCreating}
                className="min-h-12 max-h-36 min-w-0 flex-1 resize-y rounded-lg border border-border bg-background px-3 py-3 text-sm outline-none transition-colors placeholder:text-muted focus:border-primary disabled:opacity-60"
              />

              <Button
                type="submit"
                disabled={!input.trim() || isSending || isCreating}
              >
                {isSending ? "Sending..." : "Send"}
              </Button>
            </div>

            <p className="mt-2 text-[11px] text-muted">
              Enter to send · Shift + Enter for a new line
            </p>
          </form>
        </div>
      </div>
    </Card>
  );
}
