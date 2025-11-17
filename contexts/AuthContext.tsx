'use client';

import { createContext, useContext, useEffect, useState, ReactNode } from 'react';
import { createClient } from '@/lib/supabase/client';
import type { User, Session } from '@supabase/supabase-js';
import type { Database } from '@/types/database';

type UserRole = Database['public']['Tables']['users']['Row']['role'];

interface AuthContextType {
  user: User | null;
  session: Session | null;
  isAdmin: boolean;
  isLoading: boolean;
  login: (email: string, password: string) => Promise<{ error?: string }>;
  register: (email: string, password: string, fullName?: string) => Promise<{ error?: string }>;
  logout: () => Promise<void>;
  refreshSession: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [supabase] = useState(() => createClient());

  // Fetch user role from database
  const fetchUserRole = async (userId: string): Promise<UserRole> => {
    try {
      const { data, error } = await supabase
        .from('users')
        .select('role')
        .eq('id', userId)
        .single();

      if (error) {
        console.error('Supabase error fetching user role:', {
          message: error.message,
          details: error.details,
          hint: error.hint,
          code: error.code
        });
        throw error;
      }
      return (data as any)?.role || 'user';
    } catch (error: any) {
      console.error('Error fetching user role:', {
        error,
        message: error?.message,
        userId
      });
      return 'user';
    }
  };

  // Initialize session and set up auth state listener
  useEffect(() => {
    const initializeAuth = async () => {
      try {
        // Get initial session
        const { data: { session: initialSession } } = await supabase.auth.getSession();
        
        if (initialSession) {
          setSession(initialSession);
          setUser(initialSession.user);
          
          // Fetch and set user role
          const role = await fetchUserRole(initialSession.user.id);
          setIsAdmin(role === 'admin');
        }
      } catch (error) {
        console.error('Error initializing auth:', error);
      } finally {
        setIsLoading(false);
      }
    };

    initializeAuth();

    // Listen for auth state changes
    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      async (event, currentSession) => {
        setSession(currentSession);
        setUser(currentSession?.user ?? null);

        if (currentSession?.user) {
          const role = await fetchUserRole(currentSession.user.id);
          setIsAdmin(role === 'admin');
        } else {
          setIsAdmin(false);
        }

        setIsLoading(false);
      }
    );

    return () => {
      subscription.unsubscribe();
    };
  }, []);

  // Login function
  const login = async (email: string, password: string): Promise<{ error?: string }> => {
    try {
      const { data, error } = await supabase.auth.signInWithPassword({
        email,
        password,
      });

      if (error) {
        return { error: error.message };
      }

      if (data.user) {
        const role = await fetchUserRole(data.user.id);
        setIsAdmin(role === 'admin');
      }

      return {};
    } catch (error) {
      return { error: 'An unexpected error occurred during login' };
    }
  };

  // Register function
  const register = async (
    email: string,
    password: string,
    fullName?: string
  ): Promise<{ error?: string }> => {
    try {
      // Sign up with Supabase Auth
      const { data: authData, error: authError } = await supabase.auth.signUp({
        email,
        password,
      });

      if (authError) {
        return { error: authError.message };
      }

      if (!authData.user) {
        return { error: 'Failed to create user account' };
      }

      // Trigger otomatik olarak users tablosuna ekleyecek
      // Biraz bekle ki trigger çalışsın
      await new Promise(resolve => setTimeout(resolve, 1000));

      // Full name varsa güncelle
      if (fullName) {
        await (supabase as any)
          .from('users')
          .update({ full_name: fullName })
          .eq('id', authData.user.id);
      }

      // Auto-login after registration
      if (authData.session) {
        setSession(authData.session);
        setUser(authData.user);
        setIsAdmin(false); // New users are always regular users
      }

      return {};
    } catch (error) {
      return { error: 'An unexpected error occurred during registration' };
    }
  };

  // Logout function
  const logout = async (): Promise<void> => {
    try {
      await supabase.auth.signOut();
      setUser(null);
      setSession(null);
      setIsAdmin(false);
    } catch (error) {
      console.error('Error during logout:', error);
    }
  };

  // Refresh session function
  const refreshSession = async (): Promise<void> => {
    try {
      const { data: { session: refreshedSession } } = await supabase.auth.refreshSession();
      
      if (refreshedSession) {
        setSession(refreshedSession);
        setUser(refreshedSession.user);
        
        const role = await fetchUserRole(refreshedSession.user.id);
        setIsAdmin(role === 'admin');
      }
    } catch (error) {
      console.error('Error refreshing session:', error);
    }
  };

  const value: AuthContextType = {
    user,
    session,
    isAdmin,
    isLoading,
    login,
    register,
    logout,
    refreshSession,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

// Custom hook to use auth context
export function useAuth() {
  const context = useContext(AuthContext);
  
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  
  return context;
}
