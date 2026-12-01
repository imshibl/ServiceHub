"use client";

import { useQuery } from "@tanstack/react-query";
import { AppLayout } from "@/components/layout";
import { api } from "@/lib/api";
import type { PaginatedResponse, User } from "@/lib/types";

export default function AdminUsersPage() {
  const users = useQuery({ queryKey: ["admin-users"], queryFn: () => api<PaginatedResponse<User>>("/api/v1/admin/users?page_size=100") });
  return (
    <AppLayout admin>
      <h1 className="text-2xl font-bold">Customers</h1>
      <div className="mt-6 overflow-x-auto rounded-xl border border-slate-200 bg-white">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-slate-200 text-xs uppercase text-slate-500"><tr><th className="px-4 py-3">Name</th><th className="px-4 py-3">Email</th><th className="px-4 py-3">Role</th><th className="px-4 py-3">Status</th></tr></thead>
          <tbody>{users.data?.items.map((user) => <tr key={user.id} className="border-b border-slate-100 last:border-0"><td className="px-4 py-4 font-medium">{user.name}</td><td className="px-4 py-4">{user.email}</td><td className="px-4 py-4">{user.role}</td><td className="px-4 py-4">{user.is_active ? "Active" : "Inactive"}</td></tr>)}</tbody>
        </table>
      </div>
    </AppLayout>
  );
}
