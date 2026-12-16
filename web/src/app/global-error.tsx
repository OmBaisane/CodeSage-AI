"use client";

import { useEffect } from "react";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("Application error:", error);
  }, [error]);

  return (
    <html lang="en">
      <body>
        <main
          style={{
            minHeight: "100vh",
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "center",
            gap: "16px",
            fontFamily: "Arial, sans-serif",
            padding: "24px",
            textAlign: "center",
          }}
        >
          <h1>Something went wrong</h1>
          <p>CodeSage AI encountered an unexpected application error.</p>
          <button onClick={reset}>Try again</button>
        </main>
      </body>
    </html>
  );
}
