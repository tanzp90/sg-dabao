// Local-only "auth": the organizer's admin token and each participant's
// order-edit tokens live in localStorage, scoped by session slug. There are
// no accounts — anyone holding a link can view; only token holders can mutate.

function safeGet(key: string): string | null {
  if (typeof window === "undefined") return null;
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}

function safeSet(key: string, value: string) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(key, value);
  } catch {
    // localStorage may be unavailable (private browsing, quota) — degrade silently.
  }
}

export function getStoredAdminToken(slug: string): string | null {
  return safeGet(`dabao:admin:${slug}`);
}

export function setStoredAdminToken(slug: string, token: string) {
  safeSet(`dabao:admin:${slug}`, token);
}

type EditTokenMap = Record<string, string>;

function editTokensKey(slug: string) {
  return `dabao:orders:${slug}`;
}

export function getEditTokens(slug: string): EditTokenMap {
  const raw = safeGet(editTokensKey(slug));
  if (!raw) return {};
  try {
    return JSON.parse(raw) as EditTokenMap;
  } catch {
    return {};
  }
}

export function storeEditToken(slug: string, orderId: string, editToken: string) {
  const current = getEditTokens(slug);
  current[orderId] = editToken;
  safeSet(editTokensKey(slug), JSON.stringify(current));
}

export function getStoredParticipantName(): string | null {
  return safeGet("dabao:lastName");
}

export function setStoredParticipantName(name: string) {
  safeSet("dabao:lastName", name);
}
