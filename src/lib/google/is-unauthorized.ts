/** Google rejected the access token (it has expired): refresh and retry. */
export function isUnauthorized(error: unknown): boolean {
  const e = error as { code?: number; response?: { status?: number } } | null | undefined;
  return e?.code === 401 || e?.response?.status === 401;
}
