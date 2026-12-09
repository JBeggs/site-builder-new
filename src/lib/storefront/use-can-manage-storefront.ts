'use client';

import { useAuth } from '@/lib/auth-context';
import { useCustomerAuth } from '@/lib/customer-auth/customer-auth-context';

export function useCanManageStorefront(): {
  canManage: boolean;
  isLoading: boolean;
  isAuthenticated: boolean;
} {
  const { canManageSite, isAuthenticated: customerAuthed, loading: customerLoading } =
    useCustomerAuth();
  const {
    canManageCompany,
    isAuthenticated: ownerAuthed,
    isLoading: ownerLoading,
  } = useAuth();

  const canManage = Boolean(canManageSite || canManageCompany);
  const isAuthenticated = Boolean(customerAuthed || ownerAuthed);
  const isLoading = customerLoading || ownerLoading;

  return { canManage, isLoading, isAuthenticated };
}