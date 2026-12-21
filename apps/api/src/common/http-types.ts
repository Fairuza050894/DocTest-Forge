export interface RequestLike {
  method: string;
  url: string;
  headers: Record<string, string | string[] | undefined>;
  body?: unknown;
  csrfToken?: string;
}

export interface ResponseLike {
  status: number;
  body?: unknown;
  headers?: Record<string, string>;
  clearSession?: boolean;
}

export interface AuthenticatedSession {
  id: string;
  tenantId: string;
  userId: string;
  user: { id: string; tenantId: string; email: string; displayName: string };
  roles: string[];
  workspaceIds: string[];
  expiresAt: string;
}

export interface AuthenticatedRequestContext {
  session: AuthenticatedSession;
  csrfToken: string;
}
