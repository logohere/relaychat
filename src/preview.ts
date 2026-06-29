const URL_PATTERN = /https?:\/\/[^\s]+/gi;

export type LinkPreview = {
  url: string;
  kind: 'gif' | 'image' | 'video' | 'x' | 'instagram' | 'link';
  label: string;
};

export function extractUrls(text: string): string[] {
  return Array.from(text.matchAll(URL_PATTERN), (match) => match[0].replace(/[),.]+$/, ''));
}

export function classifyUrl(url: string): LinkPreview {
  const lower = url.toLowerCase();
  const host = safeHost(url);

  if (/\.(gif)(\?|#|$)/.test(lower) || host.includes('giphy.com') || host.includes('tenor.com')) {
    return { url, kind: 'gif', label: 'GIF' };
  }
  if (/\.(png|jpg|jpeg|webp|avif)(\?|#|$)/.test(lower)) {
    return { url, kind: 'image', label: 'Image' };
  }
  if (/\.(mp4|mov|webm)(\?|#|$)/.test(lower)) {
    return { url, kind: 'video', label: 'Video' };
  }
  if (host === 'x.com' || host.endsWith('.x.com') || host === 'twitter.com' || host.endsWith('.twitter.com')) {
    return { url, kind: 'x', label: 'X/Twitter' };
  }
  if (host === 'instagram.com' || host.endsWith('.instagram.com')) {
    return { url, kind: 'instagram', label: 'Instagram' };
  }
  return { url, kind: 'link', label: host || 'Link' };
}

function safeHost(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, '').toLowerCase();
  } catch {
    return '';
  }
}
