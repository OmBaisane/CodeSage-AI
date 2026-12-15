export function AdminFooter() {
  return (
    <footer className="border-t border-border px-5 py-5 text-center text-xs text-muted sm:px-8">
      <span>© {new Date().getFullYear()} CodeSage AI.</span>
      <span className="mx-2 text-border">·</span>
      <span>Administration Console</span>
    </footer>
  );
}
