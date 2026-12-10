export function planCheckoutReturnUrls(origin: string): {
  success_url: string;
  cancel_url: string;
} {
  const base = origin.replace(/\/$/, '');
  return {
    success_url: `${base}/owner?billing_return=1`,
    cancel_url: `${base}/owner?billing_return=0`,
  };
}