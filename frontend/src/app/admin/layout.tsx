import type { ReactNode } from "react";
import { AppLayout } from "@/components/layout";

export default function AdminLayout({ children }: { children: ReactNode }) {
  return <AppLayout admin>{children}</AppLayout>;
}
