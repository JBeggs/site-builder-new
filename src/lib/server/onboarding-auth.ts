import type { OnboardingState } from '@/lib/onboarding/types';
import {
  serverCreateCategory,
  serverGetCompany,
  serverListCategories,
  serverLogin,
  serverRegister,
} from './backend-server';
import { BackendApiError, isAccountExistsMessage } from './backend-api-error';

export type AuthenticatedOwner = {
  accessToken: string;
  companyId: string;
  company: Awaited<ReturnType<typeof serverGetCompany>>;
  resumed: boolean;
};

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
    const login = await serverLogin(state.email, state.password);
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
      if (err.code === 'email_not_verified') throw err;
      loginError = err;
    } else {
      throw err;
    }
  }

  // New account path (login failed with invalid credentials)
  try {
    const reg = await serverRegister({
      email: state.email,
      password: state.password,
      companyName: state.companyName || 'My Company',
      companyEmail: state.contactEmail || state.email,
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
        userMessage:
          'Registration successful. Please verify your email from the message we sent, then return here and click Launch again (use the same password).',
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
        throw new BackendApiError({
          status: 401,
          code: 'email_registered_wrong_password',
          userMessage:
            'This email is already registered. Sign in with the password you used when you created the account, or reset your password, then launch again.',
          data: { registerError: regErr.data, loginError: loginError?.data },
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