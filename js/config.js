export const API_BASE = "https://talkseven-api.elnurimanov366.workers.dev";
export const api = async (path, options = {}) => {
  const token = sessionStorage.getItem("t7_token");
  const headers = new Headers(options.headers || {});
  if (options.body && !(options.body instanceof FormData) && !headers.has("Content-Type")) headers.set("Content-Type", "application/json");
  if (token) headers.set("Authorization", `Bearer ${token}`);
  const response = await fetch(`${API_BASE}${path}`, {...options, headers});
  let data = {};
  try { data = await response.json(); } catch {}
  if (response.status === 401) {
    sessionStorage.removeItem("t7_token"); sessionStorage.removeItem("t7_user");
    if (!location.pathname.endsWith("login.html") && !location.pathname.endsWith("register.html")) location.href = "login.html";
  }
  if (!response.ok || data.ok === false) throw new Error(data.error || `Sorğu uğursuz oldu (${response.status})`);
  return data;
};
export const currentUser = () => { try { return JSON.parse(sessionStorage.getItem("t7_user") || "null"); } catch { return null; } };
