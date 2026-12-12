/** Only exact YouTube embed origins may create a browsing context. */
export function isYouTubeEmbedUrl(value: string): boolean {
  try {
    const url = new URL(value);
    return url.protocol === "https:" && !url.username && !url.password && !url.port
      && ["www.youtube.com", "youtube.com", "www.youtube-nocookie.com", "youtube-nocookie.com"].includes(url.hostname)
      && /^\/embed\/[A-Za-z0-9_-]+$/.test(url.pathname);
  } catch {
    return false;
  }
}
