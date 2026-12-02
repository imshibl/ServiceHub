"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { toast } from "sonner";
import Link from "next/link";
import { Eye, EyeOff } from "lucide-react";
import { AuthShell } from "@/components/auth-shell";
import { api, getRoleFromAccessToken, setToken } from "@/lib/api";
import type { TokenResponse } from "@/lib/types";

const schema = z.object({ email: z.string().email(), password: z.string().min(1) });
type FormValues = z.infer<typeof schema>;

export default function LoginPage() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const form = useForm<FormValues>({ resolver: zodResolver(schema) });
  const [passwordVisible, setPasswordVisible] = useState(false);

  async function submit(values: FormValues) {
    try {
      const token = await api<TokenResponse>("/api/v1/auth/login", { method: "POST", body: JSON.stringify(values) });
      const role = getRoleFromAccessToken(token.access_token);
      setToken(token.access_token);
      queryClient.clear();
      router.replace(role === "ADMIN" ? "/admin/dashboard" : "/dashboard");
      toast.success("Signed in successfully");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Sign in failed");
    }
  }

  return (
    <AuthShell title="Welcome back" description="Sign in to manage services, bookings, and updates.">
      <form onSubmit={form.handleSubmit(submit)} className="space-y-5">
        <label className="block text-sm font-semibold text-slate-700">Email address
          <input {...form.register("email")} type="email" autoComplete="email" placeholder="you@example.com" className="mt-2 w-full rounded-xl border border-slate-300 px-3.5 py-3 font-normal outline-none transition placeholder:text-slate-400 focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10" />
        </label>
        {form.formState.errors.email && <p role="alert" className="-mt-3 text-xs text-red-600">Enter a valid email address.</p>}
        <div>
          <label htmlFor="login-password" className="block text-sm font-semibold text-slate-700">Password</label>
          <div className="relative mt-2">
            <input id="login-password" {...form.register("password")} type={passwordVisible ? "text" : "password"} autoComplete="current-password" placeholder="Enter your password" className="w-full rounded-xl border border-slate-300 px-3.5 py-3 pr-12 font-normal outline-none transition placeholder:text-slate-400 focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10" />
            <button type="button" onClick={() => setPasswordVisible((visible) => !visible)} aria-label={passwordVisible ? "Hide password" : "Show password"} aria-pressed={passwordVisible} className="absolute inset-y-0 right-0 flex items-center px-3.5 text-slate-500 transition hover:text-slate-700 focus:outline-none focus-visible:ring-4 focus-visible:ring-blue-500/20">
              {passwordVisible ? <EyeOff size={18} aria-hidden="true" /> : <Eye size={18} aria-hidden="true" />}
            </button>
          </div>
        </div>
        <button disabled={form.formState.isSubmitting} className="w-full rounded-xl bg-blue-600 px-4 py-3 font-semibold text-white shadow-sm transition hover:bg-blue-700 focus:outline-none focus:ring-4 focus:ring-blue-600/20 disabled:cursor-wait disabled:opacity-60">
          {form.formState.isSubmitting ? "Signing in…" : "Sign in"}
        </button>
        <p className="pt-1 text-center text-sm text-slate-500">New to ServiceHub? <Link href="/register" className="font-semibold text-blue-700 hover:text-blue-800">Create an account</Link></p>
      </form>
    </AuthShell>
  );
}
