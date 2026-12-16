import { useMemo } from 'react';

const dataUrlToBlobCache = new Map<string, string>();
const MAX_CACHED_BLOBS = 24;

function convertDataUrlToBlobUrl(dataUrl: string): string {
  const existing = dataUrlToBlobCache.get(dataUrl);
  if (existing) return existing;

  const commaIndex = dataUrl.indexOf(',');
  if (commaIndex === -1) return dataUrl;

  const header = dataUrl.slice(0, commaIndex);
  const body = dataUrl.slice(commaIndex + 1);
  const mimeMatch = /^data:([^;,]+)/i.exec(header);
  const mimeType = mimeMatch ? mimeMatch[1] : 'video/mp4';

  try {
    let bytes: Uint8Array;
    if (/;base64/i.test(header)) {
      const binaryString = atob(body);
      const len = binaryString.length;
      bytes = new Uint8Array(len);
      for (let i = 0; i < len; i++) {
        bytes[i] = binaryString.charCodeAt(i);
      }
    } else {
      const decoded = decodeURIComponent(body);
      bytes = new TextEncoder().encode(decoded);
    }

    const blob = new Blob([bytes.buffer as ArrayBuffer], { type: mimeType });
    const objectUrl = URL.createObjectURL(blob);

    if (dataUrlToBlobCache.size >= MAX_CACHED_BLOBS) {
      const firstKey = dataUrlToBlobCache.keys().next().value;
      if (firstKey) {
        const oldUrl = dataUrlToBlobCache.get(firstKey);
        if (oldUrl) URL.revokeObjectURL(oldUrl);
        dataUrlToBlobCache.delete(firstKey);
      }
    }

    dataUrlToBlobCache.set(dataUrl, objectUrl);
    return objectUrl;
  } catch {
    return dataUrl;
  }
}

export function resolvePlayableMediaSrc(src: string | undefined): string {
  if (!src) return '';
  if (src.startsWith('data:video/') || (src.startsWith('data:') && src.length > 350_000)) {
    return convertDataUrlToBlobUrl(src);
  }
  return src;
}

export function usePlayableMediaSrc(src: string | undefined): string {
  return useMemo(() => resolvePlayableMediaSrc(src), [src]);
}
