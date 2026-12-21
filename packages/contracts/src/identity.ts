import { z } from 'zod';
import { TenantIdSchema, UserIdSchema, WorkspaceIdSchema } from './ids.js';

/**
 * Role names are a fixed system vocabulary owned by identity-access; the
 * contract keeps them as non-empty strings until that module seeds them.
 */
export const RoleNameSchema = z.string().min(1).max(60);
export type RoleName = z.infer<typeof RoleNameSchema>;

export const CurrentUserSchema = z.strictObject({
  id: UserIdSchema,
  email: z.email(),
  displayName: z.string().min(1),
  tenantId: TenantIdSchema,
  workspaceIds: z.array(WorkspaceIdSchema).optional(),
  roles: z.array(RoleNameSchema).min(1),
});
export type CurrentUser = z.infer<typeof CurrentUserSchema>;

export const AssuranceLevelSchema = z.enum(['MFA', 'UNKNOWN']);
export type AssuranceLevel = z.infer<typeof AssuranceLevelSchema>;

/**
 * Identity returned only after the configured provider has authenticated the
 * callback. Unknown keys are stripped so client-supplied fields can never ride
 * along into authorization or claim mapping.
 */
export const VerifiedIdentitySchema = z.object({
  subject: z.string().min(1).max(255),
  email: z.email().optional(),
  displayName: z.string().min(1).max(120).optional(),
  tenantHints: z.array(z.string().min(1).max(120)).max(20),
  assurance: AssuranceLevelSchema,
  development: z.boolean().optional(),
});
export type VerifiedIdentity = z.infer<typeof VerifiedIdentitySchema>;

/** Same-origin relative path only; protocol-relative and external URLs fail. */
export const ReturnUrlSchema = z
  .string()
  .min(1)
  .max(2048)
  .refine((value) => {
    if (!value.startsWith('/') || value.startsWith('//') || value.includes('\\')) return false;
    for (const character of value) {
      const code = character.charCodeAt(0);
      if (code <= 0x1f || code === 0x7f) return false;
    }
    try {
      const url = new URL(value, 'https://doctest-forge.invalid');
      return url.origin === 'https://doctest-forge.invalid';
    } catch {
      return false;
    }
  }, 'returnUrl must be a same-origin absolute path');

export const LoginRedirectSchema = z.object({
  url: z.string().min(1),
  state: z.string().min(1),
  nonce: z.string().min(1).optional(),
  expiresAt: z.iso.datetime(),
  development: z.boolean().optional(),
  notice: z.string().min(1).optional(),
});
export type LoginRedirect = z.infer<typeof LoginRedirectSchema>;

export interface IdentityProvider {
  beginLogin(returnUrl: string): Promise<LoginRedirect>;
  handleCallback(input: unknown): Promise<VerifiedIdentity>;
  logout(sessionId: string): Promise<void>;
}

export type IdentityAccessErrorCode =
  | 'OIDC_CONFIG_INVALID'
  | 'OIDC_DISCOVERY_FAILED'
  | 'INVALID_RETURN_URL'
  | 'INVALID_CALLBACK'
  | 'INVALID_STATE'
  | 'INVALID_NONCE'
  | 'INVALID_SIGNATURE'
  | 'INVALID_TOKEN'
  | 'EXPIRED_CALLBACK'
  | 'CALLBACK_REJECTED'
  | 'TOKEN_EXCHANGE_FAILED'
  | 'DEV_IDENTITY_FORBIDDEN'
  | 'DEV_IDENTITY_CONFIG_INVALID'
  | 'SAML_PROVIDER_NOT_CONFIGURED'
  | 'SAML_CONFIG_INVALID'
  | 'SAML_ASSERTION_INVALID'
  | 'SAML_LOGOUT_UNCONFIGURED'
  | 'INVALID_IDENTITY'
  | 'IDENTITY_EMAIL_REQUIRED'
  | 'TENANT_HINT_REQUIRED'
  | 'IDENTITY_NOT_PROVISIONED'
  | 'SESSION_CONFIG_INVALID'
  | 'INVALID_SESSION_ID'
  | 'INVALID_SESSION_TOKEN'
  | 'SESSION_DEPENDENCIES_MISSING';

export class IdentityAccessError extends Error {
  readonly code: IdentityAccessErrorCode;

  constructor(code: IdentityAccessErrorCode, message: string, options?: ErrorOptions) {
    super(message, options);
    this.name = 'IdentityAccessError';
    this.code = code;
  }
}
