"use client";

import { useActionState } from "react";
import Link from "next/link";
import { register } from "@/actions/auth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export default function RegisterPage() {
  const [state, formAction, pending] = useActionState(register, null);

  return (
    <div className="bg-white rounded-2xl shadow-sm border border-gray-200 p-8">
      <h2 className="text-xl font-bold text-gray-900 mb-6">Create your account</h2>
      <form action={formAction} className="space-y-4">
        <Input label="Email" name="email" type="email" required />
        <Input label="Username" name="username" required />
        <Input label="Display Name" name="displayName" required />
        <Input label="Password" name="password" type="password" required />
        {state?.error && (
          <p className="text-sm text-red-500">{state.error}</p>
        )}
        <Button type="submit" disabled={pending} className="w-full">
          {pending ? "Creating account..." : "Sign up"}
        </Button>
      </form>
      <p className="mt-4 text-sm text-center text-gray-500">
        Already have an account?{" "}
        <Link href="/login" className="text-[#667eea] hover:underline">
          Log in
        </Link>
      </p>
    </div>
  );
}
