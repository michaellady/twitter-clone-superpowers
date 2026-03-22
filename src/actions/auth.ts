"use server";

import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import {
  hashPassword,
  verifyPassword,
  createToken,
  setSessionCookie,
  clearSessionCookie,
} from "@/lib/auth";
import { registerSchema, loginSchema } from "@/lib/validators";

export async function register(prevState: unknown, formData: FormData) {
  const raw = {
    email: formData.get("email") as string,
    username: formData.get("username") as string,
    displayName: formData.get("displayName") as string,
    password: formData.get("password") as string,
  };

  const parsed = registerSchema.safeParse(raw);
  if (!parsed.success) {
    return { error: parsed.error.issues[0].message };
  }

  const { email, username, displayName, password } = parsed.data;

  const existingEmail = await db.user.findUnique({ where: { email } });
  if (existingEmail) {
    return { error: "Email already in use" };
  }

  const existingUsername = await db.user.findUnique({ where: { username } });
  if (existingUsername) {
    return { error: "Username already taken" };
  }

  const passwordHash = await hashPassword(password);
  const user = await db.user.create({
    data: { email, username, displayName, passwordHash },
  });

  const token = await createToken({ userId: user.id, username: user.username });
  await setSessionCookie(token);
  redirect("/home");
}

export async function login(prevState: unknown, formData: FormData) {
  const raw = {
    email: formData.get("email") as string,
    password: formData.get("password") as string,
  };

  const parsed = loginSchema.safeParse(raw);
  if (!parsed.success) {
    return { error: parsed.error.issues[0].message };
  }

  const { email, password } = parsed.data;

  const user = await db.user.findUnique({ where: { email } });
  if (!user) {
    return { error: "Invalid email or password" };
  }

  const valid = await verifyPassword(password, user.passwordHash);
  if (!valid) {
    return { error: "Invalid email or password" };
  }

  const token = await createToken({ userId: user.id, username: user.username });
  await setSessionCookie(token);
  redirect("/home");
}

export async function logout() {
  await clearSessionCookie();
  redirect("/login");
}
