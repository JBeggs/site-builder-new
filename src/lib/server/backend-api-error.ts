export type BackendErrorCode =
  | 'email_not_verified'
  | 'email_already_registered'
  | 'email_registered_wrong_password'
  | 'invalid_credentials'
  | 'pending_approval'
  | 'registration_failed'
  | 'authentication_required';

export class BackendApiError extends Error {
  status: number;
  code: BackendErrorCode | string;
  data: unknown;
  userMessage: string;

  constructor(params: {
    userMessage: string;
    status: number;
    code?: string;
    data?: unknown;
  }) {
    super(params.userMessage);
    this.name = 'BackendApiError';
    this.userMessage = params.userMessage;
    this.status = params.status;
    this.code = params.code || 'registration_failed';
    this.data = params.data;
  }
}

function flattenFieldErrors(error: unknown): string | null {
  if (!error || typeof error !== 'object') return null;
  const values = Object.values(error as Record<string, unknown>);
  for (const v of values) {
    if (Array.isArray(v) && v.length > 0 && typeof v[0] === 'string') return v[0];
    if (typeof v === 'string') return v;
  }
  return null;
}

export function parseBackendErrorResponse(status: number, data: unknown): BackendApiError {
  const body = (data || {}) as Record<string, unknown>;
  const code = typeof body.code === 'string' ? body.code : undefined;
  const userMessage =
    (typeof body.detail === 'string' && body.detail) ||
    (typeof body.error === 'string' && body.error) ||
    flattenFieldErrors(body.error) ||
    (code === 'email_not_verified'
      ? 'Please verify your email before signing in, then return here and launch again.'
      : null) ||
    'Request failed';

  if (status === 401) {
    return new BackendApiError({
      status: 401,
      code: 'invalid_credentials',
      userMessage: userMessage.includes('password')
        ? userMessage
        : 'Invalid email or password.',
      data,
    });
  }

  if (status === 403 && code === 'email_not_verified') {
    return new BackendApiError({
      status: 403,
      code: 'email_not_verified',
      userMessage:
        typeof body.error === 'string'
          ? body.error
          : 'Please verify your email before signing in, then return here and launch again.',
      data,
    });
  }

  if (status === 400) {
    const fieldMsg = flattenFieldErrors(body.error);
    return new BackendApiError({
      status: 400,
      code: 'registration_failed',
      userMessage: fieldMsg || userMessage,
      data,
    });
  }

  return new BackendApiError({
    status,
    code: code || 'registration_failed',
    userMessage,
    data,
  });
}

export function isAccountExistsMessage(message: string): boolean {
  return /already exists|already registered|unique/i.test(message);
}

export type RegistrationDuplicateField = 'email' | 'username';

/** Classify a 400 register response — only explicit field errors count as email/username taken. */
export function registrationDuplicateField(data: unknown): RegistrationDuplicateField | null {
  if (!data || typeof data !== 'object') return null;
  const body = data as Record<string, unknown>;
  const error = body.error;
  if (!error || typeof error !== 'object') return null;
  const fields = error as Record<string, unknown>;
  if (Object.prototype.hasOwnProperty.call(fields, 'email')) return 'email';
  if (Object.prototype.hasOwnProperty.call(fields, 'username')) return 'username';
  return null;
}

export function backendErrorDataForDebug(data: unknown): string | undefined {
  if (data === undefined || data === null) return undefined;
  try {
    const raw = JSON.stringify(data);
    if (!raw || raw === '{}') return undefined;
    return raw.length > 400 ? `${raw.slice(0, 400)}…` : raw;
  } catch {
    return undefined;
  }
}

export function backendApiErrorDebugMessage(err: BackendApiError): string {
  const backend = backendErrorDataForDebug(err.data);
  return backend ? `${err.userMessage} | backend: ${backend}` : err.userMessage;
}