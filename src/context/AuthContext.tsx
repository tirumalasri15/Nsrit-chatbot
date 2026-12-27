import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import type { Session } from '@supabase/supabase-js';
import { supabase } from '../services/supabaseClient';

export type AuthRole = 'student' | 'staff' | 'coe';

export function getChatStorageKey(role?: AuthRole | null, userId?: string | null): string {
  if (role && userId) {
    return `ems_chat_${role}_${userId}`;
  }
  return 'ems_chat_public';
}

export function deleteChatHistory(key: string): void {
  if (typeof window === 'undefined') return;
  try {
    window.sessionStorage.removeItem(key);
  } catch {
    // ignore storage errors
  }
  try {
    window.localStorage.removeItem(key);
  } catch {
    // ignore storage errors
  }
}

export interface AuthProfile {
  id: string;
  full_name: string;
  email: string | null;
  role: AuthRole;
  roll_number: string | null;
  branch_code: string | null;
  phone: string | null;
  active: boolean;
  created_at: string;
  updated_at: string;
}

interface AuthContextValue {
  session: Session | null;
  profile: AuthProfile | null;
  loading: boolean;
  refreshProfile: (accessToken?: string) => Promise<AuthProfile | null>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

async function fetchServerProfile(token: string): Promise<{ profile: AuthProfile | null; status: number; error?: string }> {
  const res = await fetch('/api/auth/me', {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    return { profile: null, status: res.status, error: data.error || 'Failed to load profile.' };
  }
  return { profile: (data.profile as AuthProfile) || null, status: res.status };
}

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [session, setSession] = useState<Session | null>(null);
  const [profile, setProfile] = useState<AuthProfile | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const profileRef = useRef<AuthProfile | null>(null);

  useEffect(() => {
    profileRef.current = profile;
  }, [profile]);

  const signOut = useCallback(async () => {
    const current = profileRef.current;
    if (current?.id && current?.role) {
      deleteChatHistory(getChatStorageKey(current.role, current.id));
    }
    if (supabase) {
      await supabase.auth.signOut().catch(() => {});
    }
    setSession(null);
    setProfile(null);
  }, []);

  const refreshProfile = useCallback(
    async (explicitToken?: string): Promise<AuthProfile | null> => {
      if (!supabase) {
        setSession(null);
        setProfile(null);
        return null;
      }

      let activeSession = session;
      if (!explicitToken) {
        const { data } = await supabase.auth.getSession();
        activeSession = data.session;
        setSession(activeSession);
      }

      const token = explicitToken || activeSession?.access_token;
      if (!token) {
        setProfile(null);
        return null;
      }

      try {
        const result = await fetchServerProfile(token);
        if (!result.profile || !result.profile.active) {
          const current = profileRef.current;
          if (current?.id && current?.role) {
            deleteChatHistory(getChatStorageKey(current.role, current.id));
          }
          await supabase.auth.signOut().catch(() => {});
          setSession(null);
          setProfile(null);
          return null;
        }
        setProfile(result.profile);
        return result.profile;
      } catch {
        setProfile(null);
        return null;
      }
    },
    [session]
  );

  useEffect(() => {
    let mounted = true;

    async function init() {
      if (!supabase) {
        if (mounted) setLoading(false);
        return;
      }

      try {
        const { data } = await supabase.auth.getSession();
        if (!mounted) return;
        setSession(data.session);

        if (data.session?.access_token) {
          const result = await fetchServerProfile(data.session.access_token);
          if (!mounted) return;
          if (result.profile && result.profile.active) {
            setProfile(result.profile);
          } else {
            await supabase.auth.signOut().catch(() => {});
            setSession(null);
            setProfile(null);
          }
        }
      } finally {
        if (mounted) setLoading(false);
      }
    }

    init();

    if (!supabase) {
      return () => {
        mounted = false;
      };
    }

    const { data: listener } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      if (!mounted) return;
      setSession(nextSession);
      if (!nextSession) {
        const current = profileRef.current;
        if (current?.id && current?.role) {
          deleteChatHistory(getChatStorageKey(current.role, current.id));
        }
        setProfile(null);
      }
    });

    return () => {
      mounted = false;
      listener.subscription.unsubscribe();
    };
  }, []);

  return (
    <AuthContext.Provider value={{ session, profile, loading, refreshProfile, signOut }}>
      {children}
    </AuthContext.Provider>
  );
};

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside AuthProvider');
  }
  return ctx;
}
