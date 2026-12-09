export type OnboardingClientDebugError = {
  httpStatus?: number;
  code?: string;
  message?: string;
  /** Where the failure happened (start, status_poll, artifact_download, …). */
  step?: string;
};

export type OnboardingApiMeta = {
  showDebugErrors?: boolean;
  debugError?: OnboardingClientDebugError;
};