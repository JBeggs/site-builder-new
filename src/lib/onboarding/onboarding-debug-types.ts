export type OnboardingClientDebugError = {
  httpStatus?: number;
  code?: string;
  message?: string;
};

export type OnboardingApiMeta = {
  showDebugErrors?: boolean;
  debugError?: OnboardingClientDebugError;
};