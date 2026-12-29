"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { ADMIN_COOKIE, signAdmin } from "@/lib/admin-cookie";
import { recentCookie, recentKinds } from "@/lib/recent";

const baseUrl = process.env.API_ADDRESS || "http://localhost:3000";

// authentication actions
export type LoginState = { error: string | null };

// Signs in and goes to the requested page, or returns why it couldn't.
export const login = async (
  _prev: LoginState,
  formData: FormData,
): Promise<LoginState> => {
  const username = formData.get("username") as string;
  const password = formData.get("password") as string;

  const res = await fetch(`${baseUrl}/auth/login`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ username, password }),
  }).catch(() => null);
  if (!res) {
    return { error: "Couldn't reach the server. Try again in a minute." };
  }
  if (!res.ok) {
    console.error("Login failed:", res.status, res.statusText);
    return {
      error:
        [400, 401, 403, 404, 422].includes(res.status) ?
          "Wrong username or password."
        : "Couldn't sign in. Try again in a minute.",
    };
  }
  const data = await res.json();
  const cookieStore = await cookies();
  // Someone else signing in starts with their own recently opened records.
  const lastUsername = cookieStore.get("username")?.value;
  if (lastUsername && lastUsername !== username) {
    for (const kind of recentKinds) cookieStore.delete(recentCookie(kind));
  }
  cookieStore.set("access_token", data.access_token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "strict",
    path: "/",
    maxAge: data.expires_in, // Set the cookie expiration based on the token's expiration
  });
  cookieStore.set("username", username, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "strict",
    path: "/",
  });
  const adminSignature = data.is_admin ? signAdmin(data.access_token) : null;
  if (adminSignature) {
    cookieStore.set(ADMIN_COOKIE, adminSignature, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "strict",
      path: "/",
      maxAge: data.expires_in,
    });
  } else {
    cookieStore.delete(ADMIN_COOKIE);
  }
  const requestedPath = formData.get("redirectTo");
  const redirectPath =
    typeof requestedPath === "string" &&
    requestedPath.startsWith("/") &&
    !requestedPath.startsWith("//") &&
    !requestedPath.includes("\\") &&
    !/[\u0000-\u001f\u007f]/.test(requestedPath)
      ? requestedPath
      : "/schedule";
  redirect(redirectPath);
  // return data;
};

export const logout = async () => {
  const cookieStore = await cookies();
  cookieStore.delete("access_token");
  cookieStore.delete("username");
  cookieStore.delete(ADMIN_COOKIE);
  for (const kind of recentKinds) cookieStore.delete(recentCookie(kind));
  redirect("/login"); // Redirect to the login page after logout
};
