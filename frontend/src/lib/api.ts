// =====================================================================
// آدرس پایهٔ API — نسبی، مطابق میزبانی IIS (فرانت روی / و بک‌اند روی /api)
// در توسعه، همان مسیر با پروکسی vite به بک‌اند محلی می‌رسد.
// =====================================================================

export const API_BASE_URL = '/api/v1';

export class ApiError extends Error {
  constructor(public status: number, message: string) {
    super(message);
    this.name = 'ApiError';
  }
}

/** فراخوانی استاندارد API — مسیر نسبی مثل /auth/login می‌گیرد */
export async function apiFetch<T>(
  path: string,
  options: RequestInit = {},
): Promise<T> {
  const res = await fetch(`${API_BASE_URL}${path}`, {
    credentials: 'include',
    headers: options.body ? { 'Content-Type': 'application/json', ...options.headers } : options.headers,
    ...options,
  });
  if (!res.ok) {
    throw new ApiError(res.status, `API ${res.status}: ${res.statusText}`);
  }
  if (res.status === 204) return undefined as T;
  return (await res.json()) as T;
}
