export default function Home() {
  return (
    <div className="flex flex-1 items-center justify-center">
      <div className="text-center space-y-6 max-w-2xl px-6">
        <h1 className="text-4xl font-bold tracking-tight text-primary">
          Fitness Tracker
        </h1>
        <p className="text-lg text-fourth">
          Track your exercises, monitor your progress over time, and crush
          your fitness goals. Sign in to get started.
        </p>
        <div className="flex justify-center gap-4">
          <a
            href="/login"
            className="inline-block rounded-full bg-secondary px-8 py-3 text-base font-medium text-primary hover:bg-fourth transition-colors"
          >
            Sign in
          </a>
          <a
            href="/register"
            className="inline-block rounded-full border border-fourth/50 px-8 py-3 text-base font-medium text-primary hover:border-primary transition-colors"
          >
            Create an account
          </a>
        </div>
      </div>
    </div>
  );
}
