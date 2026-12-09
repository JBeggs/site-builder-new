'use client';

import Link from 'next/link';
import { useState } from 'react';
import { ChevronDown, Menu, User, X } from 'lucide-react';
import { useCustomerAuth } from '@/lib/customer-auth/customer-auth-context';
import { useAuth } from '@/lib/auth-context';
import { cn } from '@/lib/utils';
import { BUILTIN_STOREFRONT_AUTH } from '@/lib/storefront/builtin-storefront';

export function StorefrontAccountNav({ brandColor }: { brandColor: string }) {
  const { isAuthenticated, profile, canManageSite, logout: customerLogout } = useCustomerAuth();
  const {
    isAuthenticated: ownerAuthed,
    canManageCompany,
    user: ownerUser,
    logout: ownerLogout,
  } = useAuth();
  const showOwnerLinks = canManageSite || (ownerAuthed && canManageCompany);
  const showAccountNav =
    isAuthenticated || showOwnerLinks || (ownerAuthed && canManageCompany);
  const [accountOpen, setAccountOpen] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  const linkClass =
    'rounded-lg px-3 py-2 text-sm font-medium text-white/90 hover:bg-white/15 hover:text-white';

  const ownerMenuItems = showOwnerLinks ? (
    <>
      <p className="px-3 py-1 text-xs font-semibold uppercase tracking-wide text-[var(--muted)]">
        Store management
      </p>
      <Link
        href="/dashboard"
        className="block px-3 py-2 text-[var(--foreground)] hover:bg-[var(--accent-soft)]"
        onClick={() => setAccountOpen(false)}
      >
        Dashboard
      </Link>
      <Link
        href="/owner?tab=editor"
        className="block px-3 py-2 text-[var(--foreground)] hover:bg-[var(--accent-soft)]"
        onClick={() => setAccountOpen(false)}
      >
        Edit site
      </Link>
      <Link
        href="/products"
        className="block px-3 py-2 text-[var(--foreground)] hover:bg-[var(--accent-soft)]"
        onClick={() => setAccountOpen(false)}
      >
        Products
      </Link>
      <Link
        href="/owner?tab=orders"
        className="block px-3 py-2 text-[var(--foreground)] hover:bg-[var(--accent-soft)]"
        onClick={() => setAccountOpen(false)}
      >
        Orders
      </Link>
      <Link
        href="/settings"
        className="block px-3 py-2 text-[var(--foreground)] hover:bg-[var(--accent-soft)]"
        onClick={() => setAccountOpen(false)}
      >
        Settings
      </Link>
      <button
        type="button"
        className="block w-full px-3 py-2 text-left text-[var(--foreground)] hover:bg-[var(--accent-soft)]"
        onClick={() => {
          if (isAuthenticated) customerLogout();
          if (ownerAuthed) ownerLogout();
          setAccountOpen(false);
        }}
      >
        Sign out
      </button>
    </>
  ) : null;

  const shopperMenuItems = (
    <>
      <Link
        href="/account"
        className="block px-3 py-2 text-[var(--foreground)] hover:bg-[var(--accent-soft)]"
        onClick={() => setAccountOpen(false)}
      >
        My account
      </Link>
      <Link
        href="/account#orders"
        className="block px-3 py-2 text-[var(--foreground)] hover:bg-[var(--accent-soft)]"
        onClick={() => setAccountOpen(false)}
      >
        My orders
      </Link>
      <button
        type="button"
        className="block w-full px-3 py-2 text-left text-[var(--foreground)] hover:bg-[var(--accent-soft)]"
        onClick={() => {
          if (isAuthenticated) customerLogout();
          if (ownerAuthed) ownerLogout();
          setAccountOpen(false);
        }}
      >
        Sign out
      </button>
    </>
  );

  const accountMenuItems = (
    <>
      {showOwnerLinks ? ownerMenuItems : shopperMenuItems}
    </>
  );

  return (
    <>
      <div className="hidden items-center gap-1 sm:flex">
        {!showAccountNav ? (
          <>
            <Link href={BUILTIN_STOREFRONT_AUTH.customerLogin} className={linkClass}>
              Login
            </Link>
            <Link
              href={BUILTIN_STOREFRONT_AUTH.customerSignup}
              className={cn(linkClass, 'bg-white/20 font-semibold text-white')}
            >
              Sign up
            </Link>
          </>
        ) : (
          <div className="relative">
            <button
              type="button"
              className={cn(linkClass, 'inline-flex items-center gap-1')}
              onClick={() => setAccountOpen((v) => !v)}
            >
              <User className="h-4 w-4" aria-hidden />
              Account
              <ChevronDown className="h-3 w-3" aria-hidden />
            </button>
            {accountOpen && (
              <div className="absolute right-0 z-50 mt-2 min-w-[12rem] rounded-lg border border-[var(--border)] bg-[var(--surface)] py-1 text-sm shadow-lg">
                <p className="border-b border-[var(--border)] px-3 py-2 text-xs text-[var(--muted)]">
                  {profile?.email || ownerUser?.email}
                </p>
                {accountMenuItems}
              </div>
            )}
          </div>
        )}
      </div>

      <button
        type="button"
        className="rounded-lg bg-white/15 p-2 text-white sm:hidden"
        aria-label={mobileOpen ? 'Close menu' : 'Open menu'}
        onClick={() => setMobileOpen((v) => !v)}
      >
        {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
      </button>

      {mobileOpen && (
        <MobileDrawerOverlay onClose={() => setMobileOpen(false)}>
          <div
            className="ml-auto flex h-full w-[min(100%,280px)] flex-col gap-2 bg-[var(--surface)] p-4 pt-16 shadow-xl"
            style={{ borderLeft: `3px solid ${brandColor}` }}
            onClick={(e) => e.stopPropagation()}
          >
            {!showAccountNav ? (
              <>
                <Link
                  href={BUILTIN_STOREFRONT_AUTH.customerLogin}
                  className="rounded-lg border border-[var(--border)] px-3 py-2 text-[var(--foreground)]"
                  onClick={() => setMobileOpen(false)}
                >
                  Login
                </Link>
                <Link
                  href="/account/signup"
                  className="rounded-lg px-3 py-2 text-center font-semibold text-white"
                  style={{ backgroundColor: brandColor }}
                  onClick={() => setMobileOpen(false)}
                >
                  Sign up
                </Link>
              </>
            ) : (
              <>
                <p className="text-sm text-[var(--muted)]">{profile?.email || ownerUser?.email}</p>
                {accountMenuItems}
              </>
            )}
          </div>
        </MobileDrawerOverlay>
      )}
    </>
  );
}

function MobileDrawerOverlay({
  children,
  onClose,
}: {
  children: React.ReactNode;
  onClose: () => void;
}) {
  return (
    <div
      className="fixed inset-0 z-40 flex bg-black/40 sm:hidden"
      role="presentation"
      onClick={onClose}
    >
      {children}
    </div>
  );
}