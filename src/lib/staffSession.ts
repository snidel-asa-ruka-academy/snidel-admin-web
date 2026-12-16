export interface StaffSession {
  accessToken: string;
  expiresAt: string;
}

const STORAGE_KEY = "snidel_admin_staff_session";

function isStaffSession(value: unknown): value is StaffSession {
  if (typeof value !== "object" || value === null) {
    return false;
  }
  const candidate = value as { accessToken?: unknown; expiresAt?: unknown };
  return (
    typeof candidate.accessToken === "string" &&
    candidate.accessToken.length > 0 &&
    typeof candidate.expiresAt === "string" &&
    candidate.expiresAt.length > 0
  );
}

function isExpired(expiresAt: string): boolean {
  const expiresAtMs = Date.parse(expiresAt);
  return !Number.isFinite(expiresAtMs) || expiresAtMs <= Date.now();
}

export function saveStaffSession(session: StaffSession): void {
  if (typeof window === "undefined") {
    return;
  }
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(session));
  } catch {
    // Bỏ qua khi trình duyệt không cho phép ghi localStorage.
  }
}

export function clearStaffSession(): void {
  if (typeof window === "undefined") {
    return;
  }
  try {
    window.localStorage.removeItem(STORAGE_KEY);
  } catch {
    // Bỏ qua khi trình duyệt không cho phép xóa localStorage.
  }
}

export function getStaffSession(): StaffSession | null {
  if (typeof window === "undefined") {
    return null;
  }
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return null;
    }
    const parsed: unknown = JSON.parse(raw);
    if (!isStaffSession(parsed) || isExpired(parsed.expiresAt)) {
      clearStaffSession();
      return null;
    }
    return parsed;
  } catch {
    clearStaffSession();
    return null;
  }
}

export function getStaffAccessToken(): string | null {
  const session = getStaffSession();
  return session ? session.accessToken : null;
}
