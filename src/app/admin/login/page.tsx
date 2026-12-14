import LoginForm from "./form";
import { Wordmark } from "@/components/Brand";
import { getSession } from "@/lib/auth";
import { redirect } from "next/navigation";

export default async function Login({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const { next } = await searchParams;
  if (await getSession()) redirect(next?.startsWith("/admin") ? next : "/admin");
  return (
    <div className="mx-auto max-w-md pt-8">
      <div className="card card-pad">
        <Wordmark />
        <p className="eyebrow mt-6">Restricted area</p>
        <h1 className="h-display mt-1 text-3xl">Admin sign-in</h1>
        <p className="mt-2 text-sm text-zinc-500">Authorised CodeGeeks administrators only. Actions are recorded in the audit log.</p>
        <LoginForm next={next?.startsWith("/admin") ? next : "/admin"} />
      </div>
    </div>
  );
}
