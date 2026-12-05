let claimedThisLoad = false;
let dismissedThisLoad = false;

export function isHomeEntryPath(pathname: string): boolean {
  if (!pathname) return true;
  return pathname === '/' || pathname === '/index.html';
}

export function isAdminPath(pathname: string): boolean {
  if (!pathname) return false;
  const normalized = pathname.toLowerCase();
  return normalized.startsWith('/bkend') || normalized.startsWith('/admin');
}

export function markIntroSeen(): void {
  dismissedThisLoad = true;
}

export function resetIntroSessionForPreview(): void {
  claimedThisLoad = false;
  dismissedThisLoad = false;
}

/**
 * Determines synchronously on initial app mount whether the intro should play.
 * Uses per-page-load memory flags so:
 * - Opening or refreshing `/` always plays the preloader immediately from frame 0.
 * - React 19 StrictMode double-mounts safely retain `claimedThisLoad`.
 * - Navigating back to `/` within the same SPA session does not replay once dismissed.
 */
export function claimIntroSession(initialPathname: string): boolean {
  if (dismissedThisLoad) {
    return false;
  }

  if (claimedThisLoad) {
    return true;
  }

  if (isAdminPath(initialPathname)) {
    return false;
  }

  if (!isHomeEntryPath(initialPathname)) {
    // User landed directly on an internal/vehicle route; mark seen so
    // navigating back to Home later in this session will not trigger the intro.
    markIntroSeen();
    return false;
  }

  claimedThisLoad = true;
  return true;
}

export function finishIntroSession(): void {
  markIntroSeen();
}
