/**
 * B10 — Placeholder (WIP) page shown after login.
 */
export default function PlaceholderPage() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-secondary">
      <div className="text-center space-y-6 max-w-lg px-6">
        <h1 className="text-5xl font-bold tracking-tight text-primary">
          Dashboard coming soon
        </h1>
        <p className="text-lg text-fourth">
          Your fitness dashboard is under construction. We will be here shortly
          with your exercise cards and progress charts.
        </p>
        <div className="flex justify-center gap-3">
          <span className="inline-block h-2 w-2 rounded-full bg-primary/40 animate-pulse" />
          <span className="inline-block h-2 w-2 rounded-full bg-fourth/50 animate-pulse" style={{ animationDelay: "0.2s" }} />
          <span className="inline-block h-2 w-2 rounded-full bg-primary/40 animate-pulse" style={{ animationDelay: "0.4s" }} />
        </div>
      </div>
    </div>
  );
}
