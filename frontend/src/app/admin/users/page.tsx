"use client";

import { useQuery } from "@tanstack/react-query";
import { LoadingRegion, Shimmer } from "@/components/shimmer";
import { api } from "@/lib/api";
import type { PaginatedResponse, User } from "@/lib/types";

export default function AdminUsersPage() {
  const users = useQuery({ queryKey: ["admin-users"], queryFn: () => api<PaginatedResponse<User>>("/api/v1/admin/users?page_size=100") });
  return (
    <>
      <div><p className="text-xs font-semibold uppercase tracking-[0.14em] text-blue-700">People</p><h1 className="mt-2 text-3xl font-bold tracking-tight text-slate-950">Customers</h1><p className="mt-2 text-sm text-slate-500">Accounts registered with your service business.</p></div>
      {users.isError && <p role="alert" className="mt-6 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">{users.error.message}</p>}
      {users.isPending && <LoadingRegion label="Loading customers" className="mt-6 overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-sm"><div className="flex gap-6 bg-slate-50 p-5">{[1,2,3].map((n) => <Shimmer key={n} className="h-4 flex-1" />)}</div>{[1,2,3,4].map((n) => <div key={n} className="flex gap-6 border-t border-slate-100 px-5 py-5">{[1,2,3].map((cell) => <Shimmer key={cell} className="h-4 flex-1" />)}</div>)}</LoadingRegion>}
      <div className="mt-6 overflow-x-auto rounded-2xl border border-slate-200/80 bg-white shadow-sm">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-slate-200 bg-slate-50/80 text-xs uppercase tracking-wide text-slate-500"><tr><th className="px-5 py-3.5">Name</th><th className="px-5 py-3.5">Email</th><th className="px-5 py-3.5">Status</th></tr></thead>
          <tbody>{users.data?.items.map((user) => <tr key={user.id} className="border-b border-slate-100 last:border-0 hover:bg-slate-50/70"><td className="px-5 py-4 font-semibold text-slate-900">{user.name}</td><td className="px-5 py-4 text-slate-600">{user.email}</td><td className="px-5 py-4"><span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${user.is_active ? "bg-emerald-50 text-emerald-700" : "bg-slate-100 text-slate-600"}`}>{user.is_active ? "Active" : "Inactive"}</span></td></tr>)}</tbody>
        </table>
        {users.data?.items.length === 0 && <p className="p-10 text-center text-sm text-slate-500">No customers have registered yet.</p>}
      </div>
    </>
  );
}
