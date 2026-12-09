'use client';

import { createContext, useContext, useEffect, useState, useCallback, type ReactNode } from 'react';
import { useRouter } from 'next/navigation';
import { auth, companies } from './api';
import { AUTH_SESSION_EXPIRED_EVENT } from './auth-events';
import type { User, Company, LoginProfile, LoginResponse, RegisterData, RegisterResponse } from './types';
import { getAuthSessionMeta, storeAuthSessionMeta } from './auth-session';
import { userCanManageStorefront } from './storefront/storefront-role';
import { STOREFRONT_OWNER_SESSION_EVENT } from './auth-events';

interface AuthContextValue {
  user: User | null;
  profile: LoginProfile | null;
  company: Company | null;
  isCompanyOwner: boolean;
  canManageCompany: boolean;
  isSuperuser: boolean;
  isAuthenticated: boolean;
  isLoading: boolean;
  applyOwnerLoginResponse: (response: LoginResponse) => void;
  login: (email: string, password: string) => Promise<LoginResponse>;
  register: (data: RegisterData) => Promise<RegisterResponse>;
  logout: () => void;
  refreshCompany: () => Promise<void>;
  setCompany: (company: Company) => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const router = useRouter();
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<LoginProfile | null>(null);
  const [company, setCompany] = useState<Company | null>(null);
  const [isCompanyOwner, setIsCompanyOwner] = useState(false);
  const [isSuperuser, setIsSuperuser] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  const canManageCompany = userCanManageStorefront({
    isCompanyOwner,
    profileRole: profile?.role,
    isStaff: user?.is_staff,
    isSuperuser: user?.is_superuser,
  });

  const applySessionFromLogin = useCallback((response: LoginResponse | RegisterResponse) => {
    if ('user' in response && response.user) {
      setUser(response.user);
    }
    if (response.profile) {
      setProfile(response.profile);
    }
    if (response.company) {
      setCompany(response.company);
    }
    const owner = Boolean(
      response.user?.is_owner ??
        ('company' in response ? response.company?.is_owner : false)
    );
    setIsCompanyOwner(owner);
    setIsSuperuser(Boolean(response.user?.is_superuser));
    storeAuthSessionMeta({
      isCompanyOwner: owner,
      profileRole: response.profile?.role ?? null,
      isStaff: response.user?.is_staff,
      isSuperuser: response.user?.is_superuser,
    });
  }, []);

  const applyOwnerLoginResponse = useCallback(
    (response: LoginResponse) => {
      applySessionFromLogin(response);
    },
    [applySessionFromLogin]
  );

  const refreshCompany = useCallback(async () => {
    try {
      const currentCompany = await companies.getCurrent();
      setCompany(currentCompany);
    } catch {
      // Company fetch failed, might not have one yet
    }
  }, []);

  useEffect(() => {
    const initAuth = async () => {
      if (!auth.isAuthenticated()) {
        return;
      }

      setIsLoading(true);
      const meta = getAuthSessionMeta();
      if (meta) {
        setIsCompanyOwner(meta.isCompanyOwner);
        if (meta.profileRole) {
          setProfile({ role: meta.profileRole as LoginProfile['role'] });
        }
        if (meta.isSuperuser) setIsSuperuser(true);
        if (meta.isStaff || meta.isSuperuser) {
          setUser((prev) => ({
            id: prev?.id ?? 0,
            email: prev?.email ?? '',
            is_staff: meta.isStaff,
            is_superuser: meta.isSuperuser,
          }));
        }
      }

      try {
        await refreshCompany();
      } catch {
        // If token is invalid, clear it
        auth.logout();
      } finally {
        setIsLoading(false);
      }
    };

    initAuth();
  }, [refreshCompany]);

  useEffect(() => {
    const onSessionExpired = () => {
      setUser(null);
      setProfile(null);
      setCompany(null);
      setIsSuperuser(false);
      router.push('/account/login');
    };
    window.addEventListener(AUTH_SESSION_EXPIRED_EVENT, onSessionExpired);
    return () => window.removeEventListener(AUTH_SESSION_EXPIRED_EVENT, onSessionExpired);
  }, [router]);

  useEffect(() => {
    const onStorefrontOwner = (event: Event) => {
      const detail = (event as CustomEvent<LoginResponse>).detail;
      if (detail) applyOwnerLoginResponse(detail);
    };
    window.addEventListener(STOREFRONT_OWNER_SESSION_EVENT, onStorefrontOwner);
    return () => window.removeEventListener(STOREFRONT_OWNER_SESSION_EVENT, onStorefrontOwner);
  }, [applyOwnerLoginResponse]);

  const login = async (email: string, password: string): Promise<LoginResponse> => {
    const response = await auth.login(email, password);
    applySessionFromLogin(response);
    return response;
  };

  const register = async (data: RegisterData): Promise<RegisterResponse> => {
    const response = await auth.register(data);
    applySessionFromLogin(response);
    return response;
  };

  const logout = () => {
    setUser(null);
    setProfile(null);
    setCompany(null);
    setIsCompanyOwner(false);
    setIsSuperuser(false);
    auth.logout();
    router.push('/account/login');
  };

  const isSuperuserEffective = Boolean(user?.is_superuser ?? isSuperuser);

  return (
    <AuthContext.Provider
      value={{
        user,
        profile,
        company,
        isCompanyOwner,
        canManageCompany,
        isSuperuser: isSuperuserEffective,
        isAuthenticated: Boolean(user) || auth.isAuthenticated(),
        isLoading,
        applyOwnerLoginResponse,
        login,
        register,
        logout,
        refreshCompany,
        setCompany,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
