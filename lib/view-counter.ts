export interface StorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}

const VIEW_STORAGE_PREFIX = "riznotes:viewed:";
const DEFAULT_COOLDOWN_MS = 12 * 60 * 60 * 1000;

export function getViewStorageKey(postId: string): string {
  return `${VIEW_STORAGE_PREFIX}${postId}`;
}

export function shouldCountView(
  postId: string,
  storage: StorageLike | null | undefined,
  nowMs: number = Date.now(),
  cooldownMs: number = DEFAULT_COOLDOWN_MS
): boolean {
  if (!postId || !storage) {
    return false;
  }

  try {
    const raw = storage.getItem(getViewStorageKey(postId));
    if (!raw) {
      return true;
    }

    const lastViewedAt = Number(raw);
    if (!Number.isFinite(lastViewedAt)) {
      return true;
    }

    return nowMs - lastViewedAt >= cooldownMs;
  } catch {
    return false;
  }
}

export function markPostViewed(
  postId: string,
  storage: StorageLike | null | undefined,
  nowMs: number = Date.now()
): void {
  if (!postId || !storage) {
    return;
  }

  try {
    storage.setItem(getViewStorageKey(postId), String(nowMs));
  } catch {}
}

export function formatViewCount(views: number): string {
  const safeViews = Math.max(0, Math.floor(Number(views) || 0));
  const formatted = safeViews.toLocaleString("en-US");
  return safeViews === 1 ? `${formatted} view` : `${formatted} views`;
}
