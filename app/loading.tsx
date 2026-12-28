export default function HomeLoading() {
  return (
    <div className="min-h-screen bg-background">
      <div className="p-6 border-b border-border flex flex-col gap-6 min-h-[250px] justify-center">
        <div className="max-w-7xl mx-auto w-full flex flex-col gap-3">
          <div className="h-10 w-48 rounded-md bg-muted animate-pulse" />
          <div className="h-5 w-80 max-w-full rounded-md bg-muted/70 animate-pulse" />
        </div>
        <div className="max-w-7xl mx-auto w-full flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <div className="h-9 w-32 rounded-lg bg-muted animate-pulse" />
            <div className="h-9 w-28 rounded-lg bg-muted animate-pulse" />
          </div>
          <div className="h-4 w-20 rounded bg-muted/70 animate-pulse" />
        </div>
      </div>

      <div className="max-w-7xl mx-auto w-full px-6 lg:px-0">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 border-x border-b border-border divide-y md:divide-y-0 md:divide-x divide-border">
          {Array.from({ length: 6 }).map((_, index) => (
            <div key={index} className="flex flex-col">
              <div className="h-48 w-full bg-muted animate-pulse" />
              <div className="p-6 flex flex-col gap-3">
                <div className="h-6 w-3/4 rounded bg-muted animate-pulse" />
                <div className="h-4 w-full rounded bg-muted/70 animate-pulse" />
                <div className="h-4 w-5/6 rounded bg-muted/70 animate-pulse" />
                <div className="h-3.5 w-28 rounded bg-muted/60 animate-pulse mt-1" />
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
