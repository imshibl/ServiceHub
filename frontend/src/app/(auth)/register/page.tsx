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
import { api, setToken } from "@/lib/api";
import type { TokenResponse } from "@/lib/types";

const schema = z.object({
  name: z.string().min(2),
  email: z.string().email(),
  password: z.string().min(8),
});
type FormValues = z.infer<typeof schema>;

export default function RegisterPage() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const form = useForm<FormValues>({ resolver: zodResolver(schema) });
  const [passwordVisible, setPasswordVisible] = useState(false);
  async function submit(values: FormValues) {
    try {
      const token = await api<TokenResponse>("/api/v1/auth/register", { method: "POST", body: JSON.stringify(values) });
      setToken(token.access_token);
      queryClient.clear();
      toast.success("Account created");
      router.replace("/dashboard");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Registration failed");
    }
  }
  return (
    <AuthShell title="Create your account" description="Join ServiceHub and keep your services and appointments in one place.">
      <form onSubmit={form.handleSubmit(submit)} className="space-y-5">
        <label className="block text-sm font-semibold text-slate-700">Full name
          <input {...form.register("name")} type="text" autoComplete="name" placeholder="Your name" className="mt-2 w-full rounded-xl border border-slate-300 px-3.5 py-3 font-normal outline-none transition placeholder:text-slate-400 focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10" />
        </label>
        {form.formState.errors.name && <p role="alert" className="-mt-3 text-xs text-red-600">Enter at least 2 characters.</p>}
        <label className="block text-sm font-semibold text-slate-700">Email address
          <input {...form.register("email")} type="email" autoComplete="email" placeholder="you@example.com" className="mt-2 w-full rounded-xl border border-slate-300 px-3.5 py-3 font-normal outline-none transition placeholder:text-slate-400 focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10" />
        </label>
        {form.formState.errors.email && <p role="alert" className="-mt-3 text-xs text-red-600">Enter a valid email address.</p>}
        <div>
          <label htmlFor="register-password" className="block text-sm font-semibold text-slate-700">Password</label>
          <div className="relative mt-2">
            <input id="register-password" {...form.register("password")} type={passwordVisible ? "text" : "password"} autoComplete="new-password" placeholder="At least 8 characters" className="w-full rounded-xl border border-slate-300 px-3.5 py-3 pr-12 font-normal outline-none transition placeholder:text-slate-400 focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10" />
            <button type="button" onClick={() => setPasswordVisible((visible) => !visible)} aria-label={passwordVisible ? "Hide password" : "Show password"} aria-pressed={passwordVisible} className="absolute inset-y-0 right-0 flex items-center px-3.5 text-slate-500 transition hover:text-slate-700 focus:outline-none focus-visible:ring-4 focus-visible:ring-blue-500/20">
              {passwordVisible ? <EyeOff size={18} aria-hidden="true" /> : <Eye size={18} aria-hidden="true" />}
            </button>
          </div>
        </div>
        {form.formState.errors.password && <p role="alert" className="-mt-3 text-xs text-red-600">Use at least 8 characters.</p>}
        <button disabled={form.formState.isSubmitting} className="w-full rounded-xl bg-blue-600 px-4 py-3 font-semibold text-white shadow-sm transition hover:bg-blue-700 focus:outline-none focus:ring-4 focus:ring-blue-600/20 disabled:cursor-wait disabled:opacity-60">
          {form.formState.isSubmitting ? "Creating account…" : "Create account"}
        </button>
        <p className="pt-1 text-center text-sm text-slate-500">Already registered? <Link href="/login" className="font-semibold text-blue-700 hover:text-blue-800">Sign in</Link></p>
      </form>
    </AuthShell>
  );
}
