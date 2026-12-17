type WorkspaceFeedbackProps = {
  error: string;
  message: string;
};

export function WorkspaceFeedback({ error, message }: WorkspaceFeedbackProps) {
  if (!error && !message) return null;

  return (
    <>
      {error && (
        <div
          role="alert"
          className="mt-5 rounded-lg border border-danger/30 bg-danger/10 p-3 text-sm text-danger"
        >
          {error}
        </div>
      )}

      {message && (
        <div
          role="status"
          className="mt-5 rounded-lg border border-success/30 bg-success/10 p-3 text-sm text-success"
        >
          {message}
        </div>
      )}
    </>
  );
}
