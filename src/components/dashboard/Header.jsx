export default function Header({
  title,
  callSummary,
  assistantSelector,
  onLogout,
}) {
  return (
    <header className="flex items-center justify-between border-b border-border-default bg-background-primary/80 px-8 py-6 backdrop-blur">
      <div className="flex flex-1 items-center gap-6">
        <h2 className="text-2xl font-semibold text-text-primary">{title}</h2>
        {assistantSelector}
      </div>
      <div className="flex items-center gap-4">
        <span className="rounded-button border border-border-default bg-background-secondary px-4 py-2 text-xs font-medium uppercase tracking-[0.2em] text-text-secondary">
          {callSummary}
        </span>
        {onLogout && (
          <button
            type="button"
            onClick={onLogout}
            className="rounded-button bg-gradient-to-r from-accent-primary via-accent-secondary to-accent-tertiary px-4 py-2 text-sm font-semibold text-text-primary transition hover:shadow-glow"
          >
            Logout
          </button>
        )}
      </div>
    </header>
  );
}
