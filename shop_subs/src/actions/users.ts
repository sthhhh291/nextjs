"use server";

import { User } from "@/types";
import { revalidatePath } from "next/cache";
import { cookies } from "next/headers";
import { SIGN_IN_AGAIN } from "@/lib/sign-in";

const baseUrl = process.env.API_ADDRESS || "http://localhost:3000";

export type UserResult = { success: boolean; error: string | null };

const authHeaders = async () => ({
  Authorization: `Bearer ${(await cookies()).get("access_token")?.value}`,
  "Content-Type": "application/json",
});

// The API's reason for a failed request, in words for the person using the app.
async function failure(res: Response, fallback: string): Promise<UserResult> {
  if (res.status === 401) return { success: false, error: SIGN_IN_AGAIN };
  const text = await res.text();
  console.error(fallback, { status: res.status, body: text });
  let detail: unknown;
  try {
    detail = JSON.parse(text).detail;
  } catch {}
  const message =
    typeof detail === "string" ? detail
    : Array.isArray(detail) && typeof detail[0]?.msg === "string" ?
      detail[0].msg
    : null;
  return { success: false, error: message ?? `${fallback} (${res.status})` };
}

// All users.
export const getUsers = async (): Promise<User[]> => {
  const res = await fetch(`${baseUrl}/auth/users`, {
    headers: await authHeaders(),
    cache: "no-store",
  });
  if (!res.ok) {
    console.error("Failed to fetch users:", res.status, res.statusText);
    throw new Error("Failed to fetch users");
  }
  return res.json();
};

// The username of whoever is signed in.
export const getSignedInUsername = async () =>
  (await cookies()).get("username")?.value ?? null;

// Adds a user. The API takes no "active" setting when adding one.
export const createUser = async (
  _prev: UserResult,
  formData: FormData,
): Promise<UserResult> => {
  const username = String(formData.get("username") ?? "").trim();
  const password = String(formData.get("password") ?? "");
  if (!username || !password) {
    return { success: false, error: "Enter a username and a password." };
  }
  try {
    const res = await fetch(`${baseUrl}/auth/users`, {
      method: "POST",
      headers: await authHeaders(),
      body: JSON.stringify({
        username,
        password,
        is_admin: formData.get("is_admin") === "on",
      }),
    });
    if (!res.ok) return failure(res, "Couldn't add the user");
  } catch {
    return { success: false, error: "Couldn't reach the server. Try again." };
  }
  revalidatePath("/users");
  return { success: true, error: null };
};

// Changes a user's username, admin access and, when one is given, password.
// Renaming yourself keeps you signed in under the new name.
export const updateUser = async (
  _prev: UserResult,
  formData: FormData,
): Promise<UserResult> => {
  const id = Number(formData.get("id"));
  const username = String(formData.get("username") ?? "").trim();
  const password = String(formData.get("password") ?? "");
  const isAdmin = formData.get("is_admin") === "on";
  if (!Number.isInteger(id) || id < 1) {
    return { success: false, error: "This user couldn't be found." };
  }
  if (!username) return { success: false, error: "Enter a username." };

  const you = await getSignedInUsername();
  const isYou = formData.get("current_username") === you;
  if (isYou && !isAdmin) {
    return {
      success: false,
      error: "You can't remove admin access from your own account.",
    };
  }
  try {
    const res = await fetch(`${baseUrl}/auth/users/${id}`, {
      method: "PUT",
      headers: await authHeaders(),
      body: JSON.stringify({
        username,
        is_admin: isAdmin,
        // Left out when blank, so the password stays as it is.
        ...(password ? { password } : {}),
      }),
    });
    if (!res.ok) return failure(res, "Couldn't save the user");
  } catch {
    return { success: false, error: "Couldn't reach the server. Try again." };
  }
  if (isYou && username !== you) {
    (await cookies()).set("username", username, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "strict",
      path: "/",
    });
  }
  revalidatePath("/users");
  return { success: true, error: null };
};

// Deletes a user.
export const deleteUser = async (user: {
  id: number;
  username: string;
}): Promise<UserResult> => {
  if (user.username === (await getSignedInUsername())) {
    return { success: false, error: "You can't delete your own account." };
  }
  try {
    const res = await fetch(`${baseUrl}/auth/users/${user.id}`, {
      method: "DELETE",
      headers: await authHeaders(),
    });
    if (!res.ok) return failure(res, "Couldn't delete the user");
  } catch {
    return { success: false, error: "Couldn't reach the server. Try again." };
  }
  revalidatePath("/users");
  return { success: true, error: null };
};
