import Link from "next/link";

export default function NotFound() {
  return (
    <div className="max-w-lg mx-auto px-4 py-20 text-center space-y-4">
      <p className="text-xs font-bold uppercase tracking-widest text-[#124B43]">
        404
      </p>
      <h1 className="font-heading text-2xl sm:text-3xl font-extrabold text-[#172522]">
        Page not found
      </h1>
      <p className="text-[14px] text-[#53615D]">
        This listing or page may have been removed, sold, or moved.
      </p>
      <div className="pt-2">
        <Link
          href="/"
          className="brand-btn inline-flex items-center px-6 py-2.5 rounded-[10px] text-[13px] font-semibold"
        >
          Browse Marketplace
        </Link>
      </div>
    </div>
  );
}
