export class ApiError extends Error {
  constructor(
    message: string,
    public readonly status: number,
    public readonly fields?: Record<string, string[]>,
  ) {
    super(message);
  }
}

export async function api<T>(url: string, init: { method?: string; body?: unknown } = {}): Promise<T> {
  const isForm = init.body instanceof FormData;
  const res = await fetch(url, {
    method: init.method ?? "GET",
    headers: isForm || init.body === undefined ? undefined : { "Content-Type": "application/json" },
    body: isForm ? (init.body as FormData) : init.body === undefined ? undefined : JSON.stringify(init.body),
    cache: "no-store",
  });
  if (res.status === 204) return undefined as T;
  const json = await res.json().catch(() => null);
  if (!res.ok) {
    throw new ApiError(json?.error?.message ?? "요청을 처리하지 못했습니다. 다시 시도해주세요.", res.status, json?.error?.fields);
  }
  return json.data as T;
}

export function errorMessage(error: unknown) {
  if (error instanceof ApiError) {
    const firstField = error.fields ? Object.values(error.fields)[0]?.[0] : undefined;
    return firstField ? `${error.message} ${firstField}` : error.message;
  }
  return "네트워크 오류가 발생했습니다. 연결을 확인하고 다시 시도해주세요.";
}
