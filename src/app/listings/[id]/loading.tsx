export default function ListingDetailLoading() {
  return (
    <div className="max-w-[1240px] mx-auto px-4 py-6 space-y-6">
      <div className="h-4 w-48 rounded skeleton" />
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-7 items-start">
        <div className="lg:col-span-8 space-y-5">
          <div className="space-y-2.5">
            <div className="flex gap-2">
              <div className="h-6 w-24 rounded-full skeleton" />
              <div className="h-6 w-20 rounded-full skeleton" />
            </div>
            <div className="h-8 w-3/4 rounded skeleton" />
            <div className="h-4 w-1/2 rounded skeleton" />
          </div>
          <div className="aspect-[4/3] max-h-[480px] w-full rounded-[14px] skeleton" />
          <div className="card-surface p-6 space-y-4">
            <div className="h-6 w-48 rounded skeleton" />
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {Array.from({ length: 6 }).map((_, i) => (
                <div key={i} className="h-12 rounded-[10px] skeleton" />
              ))}
            </div>
          </div>
        </div>

        <aside className="lg:col-span-4 space-y-4">
          <div className="card-surface p-5 space-y-4">
            <div className="h-8 w-36 rounded skeleton" />
            <div className="h-24 rounded-[12px] skeleton" />
            <div className="h-10 rounded-[10px] skeleton" />
            <div className="h-10 rounded-[10px] skeleton" />
          </div>
          <div className="card-surface p-4 flex items-center gap-3">
            <div className="w-11 h-11 rounded-full skeleton shrink-0" />
            <div className="space-y-2 flex-1">
              <div className="h-4 w-32 rounded skeleton" />
              <div className="h-3 w-44 rounded skeleton" />
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
