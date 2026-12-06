import type { OnboardingState } from '@/lib/onboarding/types';
import {
  serverCheckRegistrationEmail,
  serverCreateCategory,
  serverGetCompany,
  serverListCategories,
  serverLogin,
  serverRegister,
} from './backend-server';
import { BackendApiError, isAccountExistsMessage } from './backend-api-error';
import {
  emailAlreadyRegisteredMessage,
  emailNotVerifiedMessage,
} from './onboarding-messages';

export type AuthenticatedOwner = {
  accessToken: string;
  companyId: string;
  company: Awaited<ReturnType<typeof serverGetCompany>>;
  resumed: boolean;
};

function throwEmailAlreadyRegistered(email: string, data?: unknown): never {
  throw new BackendApiError({
    status: 409,
    code: 'email_already_registered',
    userMessage: emailAlreadyRegisteredMessage(email),
    data,
  });
}

export async function authenticateOnboardingOwner(
  state: OnboardingState
): Promise<AuthenticatedOwner> {
  if (!state.email || !state.password) {
    throw new BackendApiError({
      status: 400,
      code: 'authentication_required',
      userMessage: 'Account email and password are required to launch.',
    });
  }

  const email = state.email.trim();

  if (state.accessToken && state.backendCompanyId) {
    try {
      const company = await serverGetCompany(state.accessToken, state.backendCompanyId);
      return {
        accessToken: state.accessToken,
        companyId: state.backendCompanyId,
        company,
        resumed: true,
      };
    } catch {
      // stale token — fall through to password login
    }
  }

  let loginError: BackendApiError | null = null;
  try {
    const login = await serverLogin(email, state.password);
    const companyId = login.company?.id;
    if (!companyId) {
      throw new BackendApiError({
        status: 500,
        code: 'authentication_required',
        userMessage: 'Login succeeded but no company was returned. Contact support.',
      });
    }
    const company = await serverGetCompany(login.access, companyId);
    return {
      accessToken: login.access,
      companyId,
      company,
      resumed: true,
    };
  } catch (err) {
    if (err instanceof BackendApiError) {
      if (err.code === 'email_not_verified') {
        throw new BackendApiError({
          status: 403,
          code: 'email_not_verified',
          userMessage: emailNotVerifiedMessage(email),
          data: err.data,
        });
      }
      loginError = err;
    } else {
      throw err;
    }
  }

  // Prioritise existing-email path before attempting register (e.g. test@gmail.com + wrong password).
  if (loginError?.code === 'invalid_credentials') {
    const check = await serverCheckRegistrationEmail(email);
    if (check.registered) {
      throwEmailAlreadyRegistered(email, {
        loginError: loginError.data,
        registrationCheck: check,
      });
    }
  }

  try {
    const reg = await serverRegister({
      email,
      password: state.password,
      companyName: state.companyName || 'My Company',
      companyEmail: state.contactEmail || email,
      firstName: state.firstName,
      lastName: state.lastName,
    });

    if (reg.pending_approval) {
      throw new BackendApiError({
        status: 403,
        code: 'pending_approval',
        userMessage:
          reg.message ||
          'Your account is pending approval. You will be notified once approved, then you can launch again.',
        data: reg,
      });
    }

    if (reg.email_verification_required || !reg.access) {
      throw new BackendApiError({
        status: 403,
        code: 'email_not_verified',
        userMessage: emailNotVerifiedMessage(email),
        data: reg,
      });
    }

    const companyId = reg.company.id;
    const company = await serverGetCompany(reg.access!, companyId);
    return {
      accessToken: reg.access!,
      companyId,
      company,
      resumed: false,
    };
  } catch (regErr) {
    if (regErr instanceof BackendApiError) {
      if (regErr.code === 'email_not_verified' || regErr.code === 'pending_approval') {
        throw regErr;
      }
      if (regErr.status === 400 && isAccountExistsMessage(regErr.userMessage)) {
        throwEmailAlreadyRegistered(email, {
          registerError: regErr.data,
          loginError: loginError?.data,
        });
      }
      throw regErr;
    }
    throw regErr;
  }
}

export async function ensureShopCategory(
  accessToken: string,
  companyId: string,
  existingCategoryId?: string
): Promise<string> {
  if (existingCategoryId) return existingCategoryId;
  const categories = await serverListCategories(accessToken, companyId);
  const shop = categories.find((c) => c.name.toLowerCase() === 'shop');
  if (shop) return shop.id;
  const created = await serverCreateCategory(accessToken, companyId, 'Shop');
  return created.id;
}