export const AUTH_USER = "atanes";
export const AUTH_PASSWORD = "melissa2026";

const AUTH_KEY = "invoice-gen-auth";

export function isAuthenticated(): boolean {
  return sessionStorage.getItem(AUTH_KEY) === "1";
}

export function login(username: string, password: string): boolean {
  if (
    username.trim().toLowerCase() === AUTH_USER &&
    password === AUTH_PASSWORD
  ) {
    sessionStorage.setItem(AUTH_KEY, "1");
    return true;
  }
  return false;
}

export function logout(): void {
  sessionStorage.removeItem(AUTH_KEY);
}
