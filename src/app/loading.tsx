export default function HomeLoading() {
  return (
    <div className="max-w-[1240px] mx-auto px-4 py-4 space-y-4">
      <div className="card-surface h-20 skeleton" />
      <div className="card-surface h-14 skeleton" />
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3.5 sm:gap-5">
        {Array.from({ length: 8 }).map((_, i) => (
          <div key={i} className="card-surface overflow-hidden flex flex-col p-2 space-y-2.5">
            <div className="aspect-square rounded-[12px] skeleton" />
            <div className="px-1 space-y-2 pb-1">
              <div className="h-4 w-4/5 rounded skeleton" />
              <div className="h-5 w-2/5 rounded skeleton" />
              <div className="h-3.5 w-3/5 rounded skeleton" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
