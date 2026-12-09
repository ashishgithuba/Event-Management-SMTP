export class ApiError extends Error {
  status: number;
  fieldErrors?: Record<string, string>;
  details?: Record<string, string[]>;

  constructor(
    message: string,
    status: number,
    extra?: { fieldErrors?: Record<string, string>; details?: Record<string, string[]> }
  ) {
    super(message);
    this.status = status;
    this.fieldErrors = extra?.fieldErrors;
    this.details = extra?.details;
  }
}

export async function apiRequest<T>(
  url: string,
  options: RequestInit = {}
): Promise<T> {
  const res = await fetch(url, {
    credentials: 'include',
    headers: {
      'Content-Type': 'application/json',
      ...(options.headers || {}),
    },
    ...options,
  });

  const text = await res.text();
  let data: Record<string, unknown> = {};
  if (text) {
    try {
      data = JSON.parse(text);
    } catch {
      data = { error: text };
    }
  }

  if (!res.ok) {
    throw new ApiError(
      (data.error as string) || `Request failed with status ${res.status}`,
      res.status,
      {
        fieldErrors: data.fieldErrors as Record<string, string> | undefined,
        details: data.details as Record<string, string[]> | undefined,
      }
    );
  }

  return data as T;
}

export async function uploadFile(
  endpoint: '/api/upload/image' | '/api/upload/participant-file',
  file: File
): Promise<{ url: string; originalName: string; size: number }> {
  const formData = new FormData();
  formData.append('file', file);

  const res = await fetch(endpoint, {
    method: 'POST',
    credentials: 'include',
    body: formData,
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new ApiError(data.error || 'File upload failed', res.status);
  }
  return data;
}
