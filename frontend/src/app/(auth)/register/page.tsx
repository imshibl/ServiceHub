"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { toast } from "sonner";
import Link from "next/link";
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
  const form = useForm<FormValues>({ resolver: zodResolver(schema) });
  async function submit(values: FormValues) {
    try {
      const token = await api<TokenResponse>("/api/v1/auth/register", { method: "POST", body: JSON.stringify(values) });
      setToken(token.access_token);
      toast.success("Account created");
      router.replace("/dashboard");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Registration failed");
    }
  }
  return (
    <main className="grid min-h-screen place-items-center bg-slate-50 p-5">
      <form onSubmit={form.handleSubmit(submit)} className="w-full max-w-md rounded-xl border border-slate-200 bg-white p-7 shadow-sm">
        <h1 className="text-2xl font-bold text-slate-950">Create your account</h1>
        {(["name", "email", "password"] as const).map((field) => (
          <label key={field} className="mt-5 block text-sm font-medium capitalize text-slate-700">{field}
            <input {...form.register(field)} type={field === "password" ? "password" : field === "email" ? "email" : "text"} className="mt-2 w-full rounded-lg border border-slate-300 px-3 py-2.5 outline-none focus:border-blue-500" />
          </label>
        ))}
        <button disabled={form.formState.isSubmitting} className="mt-6 w-full rounded-lg bg-blue-600 px-4 py-2.5 font-semibold text-white">Create account</button>
        <p className="mt-5 text-center text-sm text-slate-500">Already registered? <Link href="/login" className="font-semibold text-blue-600">Sign in</Link></p>
      </form>
    </main>
  );
}
