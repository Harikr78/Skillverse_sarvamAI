const SARVAM_BASE_URL = 'https://api.sarvam.ai';

export interface SarvamHttpError extends Error {
  status?: number;
  code?: string;
}

export function getSarvamKey(): string {
  const key = process.env.SARVAM_API_KEY?.trim();
  if (!key) {
    const err = new Error(
      'SARVAM_API_KEY is not configured on the server. Add it in your server environment secrets to enable live Sarvam AI responses.'
    ) as SarvamHttpError;
    err.status = 503;
    err.code = 'SARVAM_UNCONFIGURED';
    throw err;
  }
  return key;
}

function mapSarvamError(status: number, data: Record<string, unknown>): string {
  const nestedError = data?.error as Record<string, unknown> | undefined;
  const raw = nestedError?.message ?? data?.message ?? data?.detail;

  if (status === 401 || status === 403) {
    return 'Sarvam API authentication failed. Verify that SARVAM_API_KEY is valid on the server.';
  }
  if (status === 402) {
    return 'Insufficient Sarvam API credits for this request.';
  }
  if (status === 429) {
    return 'Sarvam API rate limit reached. Please wait a moment and try again.';
  }
  if (status === 400 || status === 422) {
    return typeof raw === 'string' && raw.length < 240
      ? raw
      : 'Invalid request parameters sent to the Sarvam API.';
  }
  if (typeof raw === 'string' && raw.length < 240) {
    return raw;
  }
  return `Sarvam API returned status ${status}.`;
}

async function parseJsonSafe(response: Response): Promise<Record<string, unknown>> {
  const text = await response.text();
  if (!text) return {};
  try {
    return JSON.parse(text) as Record<string, unknown>;
  } catch {
    return {};
  }
}

export async function sarvamJsonRequest<T = Record<string, unknown>>(
  path: string,
  payload: Record<string, unknown>
): Promise<T> {
  const apiKey = getSarvamKey();
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 30000);

  try {
    const response = await fetch(`${SARVAM_BASE_URL}${path}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'api-subscription-key': apiKey,
      },
      body: JSON.stringify(payload),
      signal: controller.signal,
    });

    const data = await parseJsonSafe(response);
    if (!response.ok) {
      const err = new Error(mapSarvamError(response.status, data)) as SarvamHttpError;
      err.status = response.status;
      const nestedError = data?.error as Record<string, unknown> | undefined;
      err.code = typeof nestedError?.code === 'string' ? nestedError.code : `HTTP_${response.status}`;
      throw err;
    }
    return data as T;
  } catch (error) {
    if (error instanceof Error && error.name === 'AbortError') {
      const timeoutErr = new Error('Sarvam API request timed out. Please try again.') as SarvamHttpError;
      timeoutErr.status = 504;
      timeoutErr.code = 'SARVAM_TIMEOUT';
      throw timeoutErr;
    }
    if ((error as SarvamHttpError).status) {
      throw error;
    }
    const netErr = new Error('Unable to reach Sarvam API service. Check network connectivity.') as SarvamHttpError;
    netErr.status = 502;
    netErr.code = 'SARVAM_NETWORK_ERROR';
    throw netErr;
  } finally {
    clearTimeout(timer);
  }
}

export async function sarvamMultipartRequest<T = Record<string, unknown>>(
  path: string,
  formData: FormData
): Promise<T> {
  const apiKey = getSarvamKey();
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 35000);

  try {
    const response = await fetch(`${SARVAM_BASE_URL}${path}`, {
      method: 'POST',
      headers: {
        'api-subscription-key': apiKey,
      },
      body: formData,
      signal: controller.signal,
    });

    const data = await parseJsonSafe(response);
    if (!response.ok) {
      const err = new Error(mapSarvamError(response.status, data)) as SarvamHttpError;
      err.status = response.status;
      const nestedError = data?.error as Record<string, unknown> | undefined;
      err.code = typeof nestedError?.code === 'string' ? nestedError.code : `HTTP_${response.status}`;
      throw err;
    }
    return data as T;
  } catch (error) {
    if (error instanceof Error && error.name === 'AbortError') {
      const timeoutErr = new Error('Sarvam Speech-to-Text request timed out.') as SarvamHttpError;
      timeoutErr.status = 504;
      timeoutErr.code = 'SARVAM_TIMEOUT';
      throw timeoutErr;
    }
    if ((error as SarvamHttpError).status) {
      throw error;
    }
    const netErr = new Error('Unable to reach Sarvam Speech-to-Text service.') as SarvamHttpError;
    netErr.status = 502;
    netErr.code = 'SARVAM_NETWORK_ERROR';
    throw netErr;
  } finally {
    clearTimeout(timer);
  }
}
