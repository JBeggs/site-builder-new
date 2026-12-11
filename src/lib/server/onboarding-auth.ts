import type { OnboardingState } from '@/lib/onboarding/types';
import {
  serverCheckRegistrationEmail,
  serverCreateCategory,
  serverGetCompany,
  serverListCategories,
  serverLogin,
  serverRegister,
  siteBuilderRegistrationConfigured,
} from './backend-server';
import { BackendApiError } from './backend-api-error';
import { emailRegisteredWrongPasswordMessage } from './onboarding-messages';

export type AuthenticatedOwner = {
  accessToken: string;
  companyId: string;
  company: Awaited<ReturnType<typeof serverGetCompany>>;
  resumed: boolean;
  emailVerificationPending?: boolean;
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

function throwSiteBuilderProvisionMisconfigured(data?: unknown): never {
  throw new BackendApiError({
    status: 503,
    code: 'site_builder_secret_missing',
    userMessage:
      'Launch cannot create your owner account yet because server setup is incomplete. Ask your host to enable automatic account approval, then try again.',
    data,
    launchStep: LAUNCH_STEP,
  });
}

function ownerFromRegister(
  reg: Awaited<ReturnType<typeof serverRegister>>,
  emailVerificationPending: boolean
): Promise<AuthenticatedOwner> {
  const access = reg.access;
  if (!access) {
    if (!siteBuilderRegistrationConfigured()) {
      throwSiteBuilderProvisionMisconfigured(reg);
    }
    throw new BackendApiError({
      status: 502,
      code: 'registration_failed',
      userMessage:
        'Registration did not finish — the server could not sign you in automatically. Try again, or sign in on the owner dashboard if you already have an account.',
      data: reg,
      launchStep: LAUNCH_STEP,
    });
  }
  const companyId = reg.company.id;
  return serverGetCompany(access, companyId).then((company) => ({
    accessToken: access,
    companyId,
    company,
    resumed: false,
    emailVerificationPending,
  }));
}

async function loginOwnerWithPassword(
  email: string,
  password: string
): Promise<AuthenticatedOwner> {
  const login = await serverLogin(email, password);
  const companyId = login.company?.id;
  if (!companyId) {
    const isSuperuser = Boolean(login.user?.is_superuser);
    throw new BackendApiError({
      status: 400,
      code: 'company_context_required',
      userMessage: isSuperuser
        ? 'This platform account has no business tied to it. Register a new company to launch a site, or sign in on an already launched deployment.'
        : 'Login succeeded but no company was returned. Contact support.',
      launchStep: LAUNCH_STEP,
    });
  }
  const company = await serverGetCompany(login.access, companyId);
  return {
    accessToken: login.access,
    companyId,
    company,
    resumed: true,
    emailVerificationPending: false,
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
      // stale token — fall through
    }
  }

  const availability = await serverCheckRegistrationEmail(email);

  if (!availability.registered) {
    if (!siteBuilderRegistrationConfigured()) {
      throwSiteBuilderProvisionMisconfigured({ availability });
    }
    const reg = await serverRegister({
      email,
      password,
      companyName: state.companyName || 'My Company',
      companyEmail: state.contactEmail || email,
      firstName: state.firstName,
      lastName: state.lastName,
    });
    const verifyPending = Boolean(reg.email_verification_required && reg.access);
    return ownerFromRegister(reg, verifyPending);
  }

  try {
    return await loginOwnerWithPassword(email, password);
  } catch (err) {
    if (!(err instanceof BackendApiError)) {
      throw err;
    }
    if (err.code === 'invalid_credentials') {
      throwEmailRegisteredWrongPassword(email, {
        data: { loginError: err.data, registrationCheck: availability },
        upstream: err.upstream,
      });
    }
    err.launchStep = LAUNCH_STEP;
    throw err;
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