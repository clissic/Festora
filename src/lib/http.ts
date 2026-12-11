export type ApiFailure = { status: number; data: { ok?: boolean; error?: string; errors?: Record<string, string>; message?: string } };

export async function api<T>(path: string, init?: RequestInit): Promise<T> {
  const headers = new Headers(init?.headers);
  if (init?.body && !(init.body instanceof FormData) && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }
  const response = await fetch(path, { ...init, headers, credentials: 'include' });
  const text = await response.text();
  const data = text ? (JSON.parse(text) as ApiFailure['data']) : {};
  if (!response.ok) {
    const error = new Error(data.error || 'request') as Error & ApiFailure;
    error.status = response.status;
    error.data = data;
    throw error;
  }
  return data as T;
}

export function uploadWithProgress(path: string, file: File, onProgress: (ratio: number) => void): Promise<{ ok: boolean; id?: string; path?: string }> {
  return new Promise((resolve, reject) => {
    const body = new FormData();
    body.append('file', file);
    const request = new XMLHttpRequest();
    request.open('POST', path);
    request.withCredentials = true;
    request.upload.onprogress = (event) => {
      if (event.lengthComputable) onProgress(event.loaded / event.total);
    };
    request.onerror = () => reject(new Error('network'));
    request.onload = () => {
      const data = request.responseText ? (JSON.parse(request.responseText) as { ok?: boolean; error?: string; id?: string; path?: string }) : {};
      if (request.status >= 200 && request.status < 300) resolve({ ok: true, id: data.id, path: data.path });
      else reject(Object.assign(new Error(data.error || 'upload'), { status: request.status, data }));
    };
    request.send(body);
  });
}
