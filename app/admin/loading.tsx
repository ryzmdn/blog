export default function AdminLoading() {
  return (
    <div className="flex flex-col gap-8">
      <div className="flex items-center justify-between gap-4 border-b border-border pb-6">
        <div className="flex flex-col gap-2">
          <div className="h-7 w-36 rounded bg-muted animate-pulse" />
          <div className="h-4 w-56 rounded bg-muted/70 animate-pulse" />
        </div>
        <div className="h-8 w-24 rounded-md bg-muted animate-pulse" />
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {Array.from({ length: 4 }).map((_, index) => (
          <div
            key={index}
            className="border border-border rounded-lg bg-card p-5 flex flex-col gap-2"
          >
            <div className="h-3.5 w-16 rounded bg-muted/70 animate-pulse" />
            <div className="h-7 w-14 rounded bg-muted animate-pulse" />
          </div>
        ))}
      </div>

      <div className="border border-border rounded-lg bg-card divide-y divide-border">
        {Array.from({ length: 4 }).map((_, index) => (
          <div
            key={index}
            className="flex items-center justify-between gap-4 px-5 py-4"
          >
            <div className="flex flex-col gap-1.5 flex-1">
              <div className="h-4 w-64 max-w-full rounded bg-muted animate-pulse" />
              <div className="h-3 w-40 rounded bg-muted/70 animate-pulse" />
            </div>
            <div className="h-5 w-16 rounded bg-muted/70 animate-pulse" />
          </div>
        ))}
      </div>
    </div>
  );
}
