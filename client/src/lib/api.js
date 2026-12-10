/**
 * Lightweight API client untuk backend Eventra (/api/*).
 * Otomatis menyertakan httpOnly cookie (credentials: 'include')
 * dan menangkap header X-Served-By dari setiap response untuk badge Load Balancer.
 */

let onServedByCallback = null;

export function setServedByListener(fn) {
  onServedByCallback = fn;
}

export async function apiRequest(path, options = {}) {
  const { body, headers = {}, ...rest } = options;
  const isFormData = body instanceof FormData;

  const res = await fetch(path, {
    credentials: 'include',
    headers: isFormData
      ? headers
      : {
          'Content-Type': 'application/json',
          ...headers,
        },
    body: isFormData ? body : body !== undefined ? JSON.stringify(body) : undefined,
    ...rest,
  });

  const servedBy = res.headers.get('X-Served-By');
  if (servedBy && onServedByCallback) {
    onServedByCallback(servedBy);
  }

  const contentType = res.headers.get('content-type') || '';
  const data = contentType.includes('application/json') ? await res.json() : await res.text();

  if (!res.ok) {
    const err = new Error(
      (typeof data === 'object' && (data?.error || data?.message)) || `HTTP ${res.status}`
    );
    err.status = res.status;
    err.data = data;
    throw err;
  }

  return data;
}
