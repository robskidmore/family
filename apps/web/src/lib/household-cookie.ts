/**
 * The Household the client is currently working in. The server still checks
 * the signed-in User has an unarchived Member in it on every request, so a
 * tampered value only ever gets rejected, never trusted.
 */
export const ACTIVE_HOUSEHOLD_COOKIE = "activeHouseholdId";

export function setActiveHouseholdCookie(householdId: string) {
  document.cookie = `${ACTIVE_HOUSEHOLD_COOKIE}=${householdId}; path=/; max-age=31536000; samesite=lax`;
}

export function getActiveHouseholdCookie() {
  if (typeof document === "undefined") return undefined;
  return document.cookie
    .split("; ")
    .find((row) => row.startsWith(`${ACTIVE_HOUSEHOLD_COOKIE}=`))
    ?.slice(ACTIVE_HOUSEHOLD_COOKIE.length + 1);
}
