"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { SESSION_COOKIE, createSessionToken } from "./auth";
import { getClientIp } from "./request-ip";
import { isRateLimited } from "./rate-limit";

const LOGIN_ATTEMPT_LIMIT = 5;
const LOGIN_WINDOW_MS = 60_000;

export async function loginAction(formData: FormData) {
  const password = String(formData.get("password") ?? "").slice(0, 200);
  const nextParam = String(formData.get("next") ?? "/approvals");
  const next = nextParam.startsWith("/") ? nextParam : "/approvals";
  const expected = process.env.DASHBOARD_PASSWORD;

  const ip = await getClientIp();
  if (isRateLimited(`login:${ip}`, LOGIN_ATTEMPT_LIMIT, LOGIN_WINDOW_MS)) {
    redirect(`/login?error=1&next=${encodeURIComponent(next)}`);
  }

  if (!expected || password !== expected) {
    redirect(`/login?error=1&next=${encodeURIComponent(next)}`);
  }

  const { token, maxAgeSeconds } = await createSessionToken();
  const store = await cookies();
  store.set(SESSION_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: maxAgeSeconds,
  });

  redirect(next);
}

export async function logoutAction() {
  const store = await cookies();
  store.delete(SESSION_COOKIE);
  redirect("/");
}
