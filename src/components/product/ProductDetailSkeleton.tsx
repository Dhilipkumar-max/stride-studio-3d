/** Layout-matched loading state for the product page (Suspense fallback). */
export function ProductDetailSkeleton() {
  return (
    <div
      className="mx-auto max-w-[1440px] animate-pulse px-4 pb-16 pt-5 sm:px-6 lg:px-8"
      aria-hidden="true"
    >
      <div className="mb-5 h-3 w-56 rounded-full bg-chalk" />

      <div className="grid grid-cols-1 gap-x-8 gap-y-6 lg:grid-cols-[minmax(0,1.04fr)_minmax(0,0.96fr)] lg:items-start">
        <div className="mx-auto w-full max-w-[640px] lg:mx-0">
          <div className="aspect-square rounded-[2rem] bg-chalk" />
          <div className="mt-3 flex gap-2.5">
            {[0, 1, 2, 3].map((index) => (
              <div key={index} className="h-16 w-16 rounded-2xl bg-chalk sm:h-[70px] sm:w-[70px]" />
            ))}
          </div>
        </div>

        <div className="space-y-6">
          <div className="rounded-[2rem] border border-line bg-white p-7">
            <div className="h-3 w-36 rounded-full bg-chalk" />
            <div className="mt-4 h-11 w-3/4 rounded-2xl bg-chalk" />
            <div className="mt-4 h-4 w-44 rounded-full bg-chalk" />
            <div className="mt-6 h-8 w-28 rounded-xl bg-chalk" />
            <div className="mt-5 h-4 w-full rounded-full bg-chalk" />
            <div className="mt-2 h-4 w-2/3 rounded-full bg-chalk" />
            <div className="mt-7 flex gap-2.5">
              {[0, 1, 2].map((index) => (
                <div key={index} className="h-10 w-10 rounded-full bg-chalk" />
              ))}
            </div>
            <div className="mt-7 h-11 w-full rounded-xl bg-chalk" />
            <div className="mt-5 h-14 w-full rounded-full bg-chalk" />
          </div>
          <div className="h-[440px] rounded-[2rem] bg-chalk" />
        </div>
      </div>
      <span className="sr-only" role="status">
        Loading product studio…
      </span>
    </div>
  );
}
