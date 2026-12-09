import type { OnboardingState } from '@/lib/onboarding/types';
import {
  serverCheckRegistrationEmail,
  serverCreateCategory,
  serverGetCompany,
  serverListCategories,
  serverLogin,
  serverRegister,
} from './backend-server';
import { BackendApiError, registrationDuplicateField } from './backend-api-error';
import {
  emailNotVerifiedMessage,
  emailRegisteredWrongPasswordMessage,
} from './onboarding-messages';

export type AuthenticatedOwner = {
  accessToken: string;
  companyId: string;
  company: Awaited<ReturnType<typeof serverGetCompany>>;
  resumed: boolean;
};

const LAUNCH_STEP = 'account_setup';

function throwEmailRegisteredWrongPassword(
  email: string,
  params: { data?: unknown; upstream?: BackendApiError['upstream']; status?: number }
): never {
  throw new BackendApiError({
    status: params.status ?? 401,
    code: 'email_registered_wrong_password',
    userMessage: emailRegisteredWrongPasswordMessage(email),
    data: params.data,
    upstream: params.upstream,
    launchStep: LAUNCH_STEP,
  });
}

function throwEmailNotVerified(email: string, err: BackendApiError): never {
  throw new BackendApiError({
    status: 403,
    code: 'email_not_verified',
    userMessage: emailNotVerifiedMessage(email),
    data: err.data,
    upstream: err.upstream,
    launchStep: LAUNCH_STEP,
  });
}

async function loginOwnerWithPassword(
  email: string,
  password: string
): Promise<AuthenticatedOwner> {
  const login = await serverLogin(email, password);
  const companyId = login.company?.id;
  if (!companyId) {
    throw new BackendApiError({
      status: 500,
      code: 'authentication_required',
      userMessage: 'Login succeeded but no company was returned. Contact support.',
      launchStep: LAUNCH_STEP,
    });
  }
  const company = await serverGetCompany(login.access, companyId);
  return {
    accessToken: login.access,
    companyId,
    company,
    resumed: true,
  };
}

export async function authenticateOnboardingOwner(
  state: OnboardingState
): Promise<AuthenticatedOwner> {
  if (!state.email || !state.password) {
    throw new BackendApiError({
      status: 400,
      code: 'authentication_required',
      userMessage: 'Account email and password are required to launch.',
      launchStep: LAUNCH_STEP,
    });
  }

  const email = state.email.trim();
  const { password } = state;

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
    return await loginOwnerWithPassword(email, password);
  } catch (err) {
    if (err instanceof BackendApiError) {
      if (err.code === 'email_not_verified') {
        throwEmailNotVerified(email, err);
      }
      err.launchStep = LAUNCH_STEP;
      loginError = err;
    } else {
      throw err;
    }
  }

  if (loginError?.code === 'invalid_credentials') {
    const check = await serverCheckRegistrationEmail(email);
    if (check.registered) {
      throwEmailRegisteredWrongPassword(email, {
        data: { loginError: loginError.data, registrationCheck: check },
        upstream: loginError.upstream,
      });
    }
  }

  try {
    const reg = await serverRegister({
      email,
      password,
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
          'Account is waiting for admin approval — approve it, then press Launch again.',
        data: reg,
        launchStep: LAUNCH_STEP,
      });
    }

    if (reg.email_verification_required || !reg.access) {
      throw new BackendApiError({
        status: 403,
        code: 'email_not_verified',
        userMessage: emailNotVerifiedMessage(email),
        data: reg,
        launchStep: LAUNCH_STEP,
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
    if (!(regErr instanceof BackendApiError)) {
      throw regErr;
    }
    if (regErr.code === 'email_not_verified' || regErr.code === 'pending_approval') {
      regErr.launchStep = LAUNCH_STEP;
      throw regErr;
    }

    const registerErr = regErr;
    const duplicate =
      registerErr.status === 400 ? registrationDuplicateField(registerErr.data) : null;

    if (duplicate === 'email') {
      try {
        return await loginOwnerWithPassword(email, password);
      } catch (retryLoginErr) {
        if (retryLoginErr instanceof BackendApiError) {
          if (retryLoginErr.code === 'email_not_verified') {
            throwEmailNotVerified(email, retryLoginErr);
          }
          if (retryLoginErr.code === 'invalid_credentials') {
            throwEmailRegisteredWrongPassword(email, {
              data: {
                registerError: registerErr.data,
                loginError: retryLoginErr.data,
                note: 'register_email_duplicate_then_login_failed',
              },
              upstream: registerErr.upstream ?? retryLoginErr.upstream,
            });
          }
          retryLoginErr.launchStep = LAUNCH_STEP;
          throw retryLoginErr;
        }
        throw retryLoginErr;
      }
    }

    registerErr.launchStep = LAUNCH_STEP;
    throw registerErr;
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