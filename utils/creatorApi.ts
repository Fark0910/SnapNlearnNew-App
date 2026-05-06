import Constants from 'expo-constants';
import * as FileSystem from 'expo-file-system/legacy';
import { normalizeScanResponse, ScanResponse } from './responseParser';

const getApiBase = (): string => {
  const extra = (Constants.expoConfig as any)?.extra ?? (Constants.manifest as any)?.extra ?? {};
  const url = (extra.CREATOR_API_URL as string);
  if (__DEV__) console.log('[Creator API] base URL:', url);
  return url;
};

/**
 * Call backend POST /creator with image file, userId, optional sessionId.
 * Returns { content, sections, confidence }. Image is fetched from imageUrl and sent as multipart file.
 */
export async function scanImageForDescription(
  imageUrl: string,
  userId: string,
  getIdToken: () => Promise<string | undefined>
): Promise<ScanResponse> {
  const token = await getIdToken();
  if (!token) throw new Error('Not authenticated');

  const apiBase = getApiBase().replace(/\/$/, '');
  const url = `${apiBase}/creator`;

  // RN + FastAPI multipart works more reliably with a local file uri than with a Blob
  const localPath = `${FileSystem.cacheDirectory}snapnlearn_scan_${Date.now()}.jpg`;
  const download = await FileSystem.downloadAsync(imageUrl, localPath);
  if (download.status !== 200) throw new Error(`Failed to download image: ${download.status}`);

  const form = new FormData();
  form.append('image', {
    uri: download.uri,
    name: 'image.jpg',
    type: 'image/jpeg',
  } as any);
  form.append('userId', userId);
  form.append('sessionId', '');

  let res: Response;
  try {
    res = await fetch(url, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        Accept: 'application/json',
      },
      body: form,
    });
  } finally {
    // Best-effort cleanup
    FileSystem.deleteAsync(download.uri, { idempotent: true }).catch(() => {});
  }

  if (!res.ok) {
    // Try to extract a clean error message from backend JSON: { detail: "some errors" }
    let message = `Creator API error: ${res.status}`;
    try {
      const errorBody = await res.json();
      if (typeof errorBody?.detail === 'string') {
        message = errorBody.detail;
      } else if (Array.isArray(errorBody?.errors) && errorBody.errors.length > 0) {
        // Pydantic-style validation errors
        const first = errorBody.errors[0];
        message = first?.msg || JSON.stringify(errorBody.errors);
      } else {
        message = JSON.stringify(errorBody);
      }
    } catch {
      const text = await res.text();
      if (text) message = text;
    }
    throw new Error(message);
  }

  const raw = await res.json();
  const data = normalizeScanResponse(raw);
  if (!data.content && !data.sections) throw new Error('Invalid creator response');
  return data;
}
