export default function BlogPostLoading() {
  return (
    <div className="min-h-screen bg-background">
      <div className="border-b border-border">
        <div className="max-w-7xl mx-auto flex flex-col gap-6 p-6">
          <div className="flex items-center gap-3">
            <div className="h-6 w-6 rounded bg-muted animate-pulse" />
            <div className="h-6 w-20 rounded-md bg-muted animate-pulse" />
            <div className="h-4 w-28 rounded bg-muted/70 animate-pulse" />
            <div className="h-4 w-20 rounded bg-muted/70 animate-pulse" />
          </div>
          <div className="h-12 w-3/4 max-w-2xl rounded-md bg-muted animate-pulse" />
          <div className="h-5 w-2/3 max-w-xl rounded bg-muted/70 animate-pulse" />
        </div>
      </div>

      <div className="flex divide-x divide-border max-w-7xl mx-auto px-4 md:px-0">
        <main className="w-full p-0 border-x border-border">
          <div className="w-full h-[420px] bg-muted animate-pulse" />
          <div className="p-6 lg:p-10 flex flex-col gap-4">
            <div className="h-7 w-1/2 rounded bg-muted animate-pulse" />
            <div className="h-4 w-full rounded bg-muted/70 animate-pulse" />
            <div className="h-4 w-11/12 rounded bg-muted/70 animate-pulse" />
            <div className="h-4 w-4/5 rounded bg-muted/70 animate-pulse" />
            <div className="h-32 w-full rounded-lg bg-muted/60 animate-pulse my-4" />
            <div className="h-4 w-full rounded bg-muted/70 animate-pulse" />
            <div className="h-4 w-3/4 rounded bg-muted/70 animate-pulse" />
          </div>
        </main>

        <aside className="hidden lg:block w-[350px] shrink-0 p-6 lg:p-10 bg-muted/40">
          <div className="flex flex-col gap-6">
            <div className="flex items-center gap-3">
              <div className="h-8 w-8 rounded-full bg-muted animate-pulse" />
              <div className="flex flex-col gap-1.5 flex-1">
                <div className="h-4 w-28 rounded bg-muted animate-pulse" />
                <div className="h-3 w-20 rounded bg-muted/70 animate-pulse" />
              </div>
            </div>
            <div className="border border-border rounded-lg p-6 bg-card flex flex-col gap-3">
              <div className="h-4 w-24 rounded bg-muted animate-pulse" />
              <div className="h-3.5 w-full rounded bg-muted/70 animate-pulse" />
              <div className="h-3.5 w-5/6 rounded bg-muted/70 animate-pulse" />
              <div className="h-3.5 w-4/6 rounded bg-muted/70 animate-pulse" />
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
