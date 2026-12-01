"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { toast } from "sonner";
import Link from "next/link";
import { api, setToken } from "@/lib/api";
import type { TokenResponse, User } from "@/lib/types";

const schema = z.object({ email: z.string().email(), password: z.string().min(1) });
type FormValues = z.infer<typeof schema>;

export default function LoginPage() {
  const router = useRouter();
  const form = useForm<FormValues>({ resolver: zodResolver(schema) });

  async function submit(values: FormValues) {
    try {
      const token = await api<TokenResponse>("/api/v1/auth/login", { method: "POST", body: JSON.stringify(values) });
      setToken(token.access_token);
      const user = await api<User>("/api/v1/auth/me");
      router.replace(user.role === "ADMIN" ? "/admin/dashboard" : "/dashboard");
      toast.success("Signed in successfully");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Sign in failed");
    }
  }

  return (
    <main className="grid min-h-screen place-items-center bg-slate-50 p-5">
      <form onSubmit={form.handleSubmit(submit)} className="w-full max-w-md rounded-xl border border-slate-200 bg-white p-7 shadow-sm">
        <h1 className="text-2xl font-bold text-slate-950">Welcome back</h1>
        <p className="mt-1 text-sm text-slate-500">Sign in to ServiceHub</p>
        <label className="mt-6 block text-sm font-medium text-slate-700">Email
          <input {...form.register("email")} type="email" className="mt-2 w-full rounded-lg border border-slate-300 px-3 py-2.5 outline-none focus:border-blue-500" />
        </label>
        {form.formState.errors.email && <p className="mt-1 text-xs text-red-600">Enter a valid email</p>}
        <label className="mt-4 block text-sm font-medium text-slate-700">Password
          <input {...form.register("password")} type="password" className="mt-2 w-full rounded-lg border border-slate-300 px-3 py-2.5 outline-none focus:border-blue-500" />
        </label>
        <button disabled={form.formState.isSubmitting} className="mt-6 w-full rounded-lg bg-blue-600 px-4 py-2.5 font-semibold text-white hover:bg-blue-700 disabled:opacity-60">
          {form.formState.isSubmitting ? "Signing in..." : "Sign in"}
        </button>
        <p className="mt-5 text-center text-sm text-slate-500">New to ServiceHub? <Link href="/register" className="font-semibold text-blue-600">Create account</Link></p>
      </form>
    </main>
  );
}
