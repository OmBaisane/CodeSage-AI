import { apiRequest } from "./api";

export interface AuthUser {
  id: string;
  email: string;
  name: string | null;
  role: "USER" | "ADMIN";
}

interface AuthResponse {
  user: AuthUser;
}

interface AuthMutationResponse {
  user: {
    id: string;
    email: string;
    createdAt: string;
  };
}

interface MessageResponse {
  message: string;
}

export interface RegisterInput {
  name: string;
  email: string;
  password: string;
}

export interface LoginInput {
  email: string;
  password: string;
}

export async function register(input: RegisterInput): Promise<AuthUser> {
  await apiRequest<AuthMutationResponse>("/auth/register", {
    method: "POST",
    body: input,
  });

  return getCurrentUser();
}

export async function login(input: LoginInput): Promise<AuthUser> {
  await apiRequest<AuthMutationResponse>("/auth/login", {
    method: "POST",
    body: input,
  });

  return getCurrentUser();
}

export async function getCurrentUser(): Promise<AuthUser> {
  const response = await apiRequest<AuthResponse>("/auth/me");

  return response.user;
}

export async function logout(): Promise<void> {
  await apiRequest<MessageResponse>("/auth/logout", {
    method: "POST",
  });
}

export async function updateName(name: string): Promise<AuthUser> {
  const response = await apiRequest<{
    user: { id: string; name: string | null };
  }>("/auth/name", {
    method: "PATCH",
    body: { name },
  });

  return getCurrentUser();
}

export async function changePassword(input: {
  currentPassword: string;
  newPassword: string;
}) {
  return apiRequest("/auth/password", {
    method: "PATCH",
    body: input,
  });
}

export async function deleteAccount(input: { password: string }) {
  return apiRequest("/auth/account", {
    method: "DELETE",
    body: input,
  });
}
