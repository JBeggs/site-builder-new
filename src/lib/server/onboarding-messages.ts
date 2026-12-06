export function emailNotVerifiedMessage(email: string): string {
  return (
    `The address ${email} is already registered but email verification is not complete. ` +
    `If you can open that inbox, use the verification link, then launch again with the same password.\n\n` +
    `If you cannot access that inbox (for example a test or shared Gmail you do not control), ` +
    `go back to review, choose a different owner email you can verify, and launch again.`
  );
}

export function emailAlreadyRegisteredMessage(email: string): string {
  return (
    `The email ${email} is already registered on 3Pillars.\n\n` +
    `• If this is your account: enter the correct password on the review screen, then launch again.\n` +
    `• If you do not know that password: use a different owner email address on the review screen instead.`
  );
}