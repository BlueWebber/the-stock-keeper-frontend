import config from "../config";
import { Problem, type WireBody } from "./problem";

// Every call returns a result instead of throwing, mirroring the backend: { ok: true, data } or { ok: false, problem }.
type ApiResult<T> = { ok: true; data: T } | { ok: false; problem: Problem };

const request = async <T>(method: "GET" | "POST", path: string, body?: unknown): Promise<ApiResult<T>> => {
  let response: Response;
  try {
    response = await fetch(config.apiUrl + path, {
      method,
      headers: body === undefined ? undefined : { "Content-Type": "application/json" },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  } catch {
    return { ok: false, problem: Problem.network() };
  }

  if (response.ok) {
    return { ok: true, data: (await response.json()) as T };
  }

  const date = response.headers.get("Date");
  let wire: WireBody = {};
  try {
    wire = (await response.json()) as WireBody;
  } catch {
    // A body that isn't the wire shape (a proxy's 502, a 500 page): keep the status, no codes.
  }
  if (!wire.errors && !wire.generalErrors) {
    wire = { generalErrors: [{ code: `http.${response.status}` }] };
  }
  return { ok: false, problem: new Problem(response.status, wire, date ? new Date(date) : null) };
};

const get = <T>(path: string) => request<T>("GET", path);
const post = <T>(path: string, body: unknown) => request<T>("POST", path, body);

// The backend has no search yet, so pickers load every page (fine for a small shop's lists).
const getAll = async <T>(path: string): Promise<ApiResult<T[]>> => {
  const all: T[] = [];
  const separator = path.includes("?") ? "&" : "?";
  for (let page = 1; page <= 100; page++) {
    const result = await get<T[]>(`${path}${separator}page=${page}`);
    if (!result.ok) return result;
    all.push(...result.data);
    if (result.data.length < config.pageSize) break;
  }
  return { ok: true, data: all };
};

export { get, post, getAll };
export type { ApiResult };
