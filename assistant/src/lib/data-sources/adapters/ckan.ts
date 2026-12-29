/**
 * Minimal CKAN action-API client shared by the TAT Open Data Catalog and
 * data.go.th providers. Handles timeouts, response validation, and a
 * bounded download size so a misbehaving endpoint cannot exhaust memory.
 */

const DEFAULT_TIMEOUT_MS = 120_000;
const MAX_DOWNLOAD_BYTES = 120 * 1024 * 1024; // 120 MB

export interface CkanPackage {
  name: string;
  title?: string;
  license_id?: string;
  license_title?: string;
  metadata_modified?: string | null;
  organization?: { name?: string; title?: string };
  resources?: CkanResource[];
}

export interface CkanResource {
  id: string;
  name?: string;
  format?: string;
  url?: string;
  size?: number | null;
  last_modified?: string | null;
}

async function fetchWithTimeout(url: string, timeoutMs: number): Promise<Response> {
  return fetch(url, { signal: AbortSignal.timeout(timeoutMs) });
}

async function fetchJson<T>(url: string, timeoutMs = DEFAULT_TIMEOUT_MS): Promise<T> {
  const response = await fetchWithTimeout(url, timeoutMs);
  if (!response.ok) {
    throw new Error(`CKAN request failed (${response.status}): ${url}`);
  }
  const body = (await response.json()) as { success?: boolean; result?: T; error?: unknown };
  if (!body.success || body.result === undefined) {
    throw new Error(`CKAN request returned success=false: ${url}`);
  }
  return body.result;
}

export async function packageShow(baseUrl: string, packageName: string): Promise<CkanPackage> {
  const url = `${baseUrl.replace(/\/+$/, '')}/api/3/action/package_show?id=${encodeURIComponent(packageName)}`;
  return fetchJson<CkanPackage>(url);
}

export async function packageSearch(
  baseUrl: string,
  query: string,
  rows = 10,
): Promise<{ count: number; results: CkanPackage[] }> {
  const url = `${baseUrl.replace(/\/+$/, '')}/api/3/action/package_search?q=${encodeURIComponent(query)}&rows=${rows}`;
  return fetchJson<{ count: number; results: CkanPackage[] }>(url);
}

/**
 * Picks the preferred resource from a package: the given format, largest
 * first (bulk datasets often ship several files).
 */
export function pickResource(
  pkg: CkanPackage,
  format: string,
): CkanResource | undefined {
  const resources = (pkg.resources ?? []).filter(
    (r) => (r.format ?? '').toLowerCase() === format.toLowerCase() && Boolean(r.url),
  );
  resources.sort((a, b) => (b.size ?? 0) - (a.size ?? 0));
  return resources[0];
}

/** Downloads a resource as text with a hard size cap. */
export async function downloadResource(
  url: string,
  options: { maxBytes?: number; timeoutMs?: number } = {},
): Promise<string> {
  const maxBytes = options.maxBytes ?? MAX_DOWNLOAD_BYTES;
  const response = await fetchWithTimeout(url, options.timeoutMs ?? DEFAULT_TIMEOUT_MS);
  if (!response.ok) {
    throw new Error(`Resource download failed (${response.status}): ${url}`);
  }
  const reader = response.body?.getReader();
  if (!reader) throw new Error(`Resource download returned an empty body: ${url}`);

  const chunks: Uint8Array[] = [];
  let received = 0;
  const decoder = new TextDecoder();
  let text = '';
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    received += value.byteLength;
    if (received > maxBytes) {
      reader.cancel();
      throw new Error(`Resource exceeds size limit (${received} > ${maxBytes} bytes): ${url}`);
    }
    chunks.push(value);
  }
  for (const chunk of chunks) {
    text += decoder.decode(chunk, { stream: true });
  }
  text += decoder.decode();
  return text;
}
