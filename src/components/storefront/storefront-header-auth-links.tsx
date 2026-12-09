'use client';

import Link from 'next/link';
import { BUILTIN_STOREFRONT_AUTH } from '@/lib/storefront/builtin-storefront';
import { useCanManageStorefront } from '@/lib/storefront/use-can-manage-storefront';
import { cn } from '@/lib/utils';

/** Main header auth links — visible outside the Account dropdown only. */
export function StorefrontHeaderAuthLinks({
  className,
  linkClassName,
  onNavigate,
}: {
  className?: string;
  linkClassName?: string;
  onNavigate?: () => void;
}) {
  const { canManage, isAuthenticated, isLoading } = useCanManageStorefront();

  if (isLoading) return null;

  const base =
    linkClassName ??
    'text-sm font-semibold text-[var(--muted)] hover:text-[var(--foreground)]';

  if (canManage) {
    return (
      <div className={cn('flex items-center gap-4', className)}>
        <Link href="/owner?tab=overview" className={base} onClick={onNavigate}>
          Dashboard
        </Link>
      </div>
    );
  }

  if (isAuthenticated) {
    return (
      <div className={cn('flex items-center gap-4', className)}>
        <Link href="/account" className={base} onClick={onNavigate}>
          My account
        </Link>
        <Link href="/account#orders" className={base} onClick={onNavigate}>
          My orders
        </Link>
      </div>
    );
  }

  return (
    <div className={cn('flex items-center gap-3', className)}>
      <Link
        href={BUILTIN_STOREFRONT_AUTH.customerLogin}
        className={base}
        onClick={onNavigate}
      >
        Sign in
      </Link>
    </div>
  );
}