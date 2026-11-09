"use client";

/** Full-screen blocking loader: a single teal spinner on a soft veil. */
export default function Loading() {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-white/60 backdrop-blur-[1px]">
      <span
        role="status"
        aria-label="Loading"
        className="size-10 animate-spin rounded-full border-[3px] border-primary/15 border-t-primary"
      />
    </div>
  );
}

export const LoadingProgress = () => {
  return (
    <div className="fixed top-0 left-0 w-full h-1 z-50 overflow-hidden bg-transparent">
      <div className="h-full bg-primary animate-loading-bar" />
    </div>
  );
};
