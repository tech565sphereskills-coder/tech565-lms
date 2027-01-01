import React, { createContext, useContext, useState } from 'react';
import { User, UserRole } from '@/types';
import { DEMO_USERS } from '@/data/lmsData';
import { DEMO_MODE, tokenStorage, USE_MOCK_API } from '@/services/api';
import { authService } from '@/services/endpoints';

interface AuthContextValue {
  user: User | null;
  isAuthenticated: boolean;
  authLoading: boolean;
  authError: string | null;
  loginAsRole: (role: UserRole, customEmail?: string) => void;
  loginWithCredentials: (email: string, password: string) => Promise<User>;
  registerStudent: (payload: {
    first_name: string;
    last_name: string;
    email: string;
    phone_number: string;
    learning_preference: User['learning_preference'];
    skill_level: User['skill_level'];
    course_id?: string;
    password?: string;
    password_confirmation?: string;
    accept_policy?: boolean;
    policy_version?: string;
  }) => Promise<{ dev_verification_code?: string; email_delivery_mode?: string }>;
  logout: () => void;
  updateProfile: (updates: Partial<User>) => void;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

const USER_STORAGE_KEY = 'tech565_current_user';

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(() => {
    try {
      const saved = localStorage.getItem(USER_STORAGE_KEY);
      if (saved) return JSON.parse(saved) as User;
      return DEMO_MODE ? DEMO_USERS.student : null;
    } catch {
      return DEMO_MODE ? DEMO_USERS.student : null;
    }
  });
  const [authLoading, setAuthLoading] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  const persistUser = (next: User | null) => {
    setUser(next);
    if (next) {
      localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(next));
      if (USE_MOCK_API && !tokenStorage.getAccess()) {
        tokenStorage.setTokens(`mock-jwt-${next.role}-token`);
      }
    } else {
      localStorage.removeItem(USER_STORAGE_KEY);
      tokenStorage.clear();
    }
  };

  const loginAsRole = (role: UserRole, customEmail?: string) => {
    const base = DEMO_USERS[role];
    persistUser({
      ...base,
      email: customEmail && customEmail.trim() ? customEmail.trim() : base.email,
    });
  };

  const loginWithCredentials = async (email: string, password: string) => {
    setAuthLoading(true);
    setAuthError(null);
    try {
      const authedUser = await authService.login(email, password);
      persistUser(authedUser);
      return authedUser;
    } catch (err) {
      const message =
        err instanceof Error ? err.message : 'Authentication failed.';
      setAuthError(message);
      throw err;
    } finally {
      setAuthLoading(false);
    }
  };

  const registerStudent: AuthContextValue['registerStudent'] = async (payload) => {
    setAuthLoading(true);
    setAuthError(null);
    try {
      const regResult = await authService.register(payload);
      const created = regResult.user;
      const newUser: User = {
        ...created,
        phone_number: created.phone_number ?? payload.phone_number,
        learning_preference:
          created.learning_preference ?? payload.learning_preference,
        skill_level: created.skill_level ?? payload.skill_level,
        enrolled_course_ids: payload.course_id
          ? [payload.course_id]
          : created.enrolled_course_ids ?? ['course-1'],
        role: created.role ?? 'student',
        status: created.status ?? 'pending',
      };
      if (newUser.status !== 'pending') {
        persistUser(newUser);
      }
      return {
        dev_verification_code: regResult.dev_verification_code,
        email_delivery_mode: regResult.email_delivery_mode,
      };
    } catch (err) {
      const message =
        err instanceof Error ? err.message : 'Registration failed.';
      setAuthError(message);
      throw err;
    } finally {
      setAuthLoading(false);
    }
  };

  const logout = () => {
    const refresh = tokenStorage.getRefresh() ?? undefined;
    const access = tokenStorage.getAccess() ?? undefined;
    persistUser(null);
    void authService.logout(refresh, access);
  };

  React.useEffect(() => {
    const handleExpired = () => {
      persistUser(null);
    };
    window.addEventListener('tech565:auth-expired', handleExpired);
    return () => window.removeEventListener('tech565:auth-expired', handleExpired);
  }, []);

  const updateProfile = (updates: Partial<User>) => {
    if (!user) return;
    void authService.updateProfile(updates).catch(() => undefined);
    persistUser({ ...user, ...updates });
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        isAuthenticated: Boolean(user),
        authLoading,
        authError,
        loginAsRole,
        loginWithCredentials,
        registerStudent,
        logout,
        updateProfile,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
