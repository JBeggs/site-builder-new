export class SiteResetExecutionError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'SiteResetExecutionError';
  }
}