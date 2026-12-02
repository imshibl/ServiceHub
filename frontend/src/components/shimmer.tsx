import type { ReactNode } from "react";

export function Shimmer({ className = "" }: { className?: string }) {
  return <div aria-hidden="true" className={`shimmer rounded-md ${className}`} />;
}

export function LoadingRegion({
  label,
  children,
  className = "",
}: {
  label: string;
  children: ReactNode;
  className?: string;
}) {
  return <div role="status" aria-label={label} className={className}>{children}</div>;
}
