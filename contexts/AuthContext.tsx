import React, { createContext, useContext, useState, useEffect } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { authApi } from '@/lib/authApi';

interface User {
  id: string;
  username: string;
  email?: string;
  role: string;
  status: string;
}

interface AuthContextType {
  isAuthenticated: boolean;
  user: User | null;
  login: (username: string, password: string, role?: string) => Promise<{ success: boolean; error?: string }>;
  logout: () => Promise<void>;
  isLoading: boolean;
  refreshAuth: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

const AUTH_TOKEN_KEY = 'accessToken';
const USER_DATA_KEY = 'user_data';
const TOKEN_EXPIRY_KEY = 'token_expiry';

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  // Check if user is already authenticated on app start
  useEffect(() => {
    checkAuthStatus();
  }, []);

  const checkAuthStatus = async () => {
    try {
      const [token, userData, tokenExpiry] = await Promise.all([
        AsyncStorage.getItem(AUTH_TOKEN_KEY),
        AsyncStorage.getItem(USER_DATA_KEY),
        AsyncStorage.getItem(TOKEN_EXPIRY_KEY)
      ]);

      if (token && userData && tokenExpiry) {
        const expiryTime = new Date(tokenExpiry);
        const now = new Date();

        if (now < expiryTime) {
          const parsedUser = JSON.parse(userData);
          setUser(parsedUser);
          setIsAuthenticated(true);
        } else {
          await clearAuthData();
        }
      } else {
        await clearAuthData();
      }
    } catch (error) {
      console.error('Error checking auth status:', error);
      await clearAuthData();
    } finally {
      setIsLoading(false);
    }
  };

  const clearAuthData = async () => {
    try {
      await Promise.all([
        AsyncStorage.removeItem(AUTH_TOKEN_KEY),
        AsyncStorage.removeItem(USER_DATA_KEY),
        AsyncStorage.removeItem(TOKEN_EXPIRY_KEY)
      ]);
      setUser(null);
      setIsAuthenticated(false);
    } catch (error) {
      console.error('Error clearing auth data:', error);
    }
  };

  const login = async (username: string, password: string, role?: string): Promise<{ success: boolean; error?: string }> => {
    try {
      setIsLoading(true);

      const result = await authApi.login(username, password);

      if (result.success && result.data) {
        const userData: User = {
          id: result.data.user.id,
          username: result.data.user.username,
          email: result.data.user.email,
          role: result.data.user.role,
          status: result.data.user.status,
        };

        const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString();

        await Promise.all([
          AsyncStorage.setItem(USER_DATA_KEY, JSON.stringify(userData)),
          AsyncStorage.setItem(TOKEN_EXPIRY_KEY, expiresAt)
        ]);

        setUser(userData);
        setIsAuthenticated(true);
        
        return { success: true };
      }

      return { 
        success: false, 
        error: result.error || 'Login failed' 
      };
    } catch (error) {
      console.error('Login error:', error);
      return { 
        success: false, 
        error: error instanceof Error ? error.message : 'Login failed' 
      };
    } finally {
      setIsLoading(false);
    }
  };

  const refreshAuth = async () => {
    try {
      const result = await authApi.refreshToken();
      if (!result.success) {
        await clearAuthData();
      }
    } catch (error) {
      console.error('Token refresh error:', error);
      await clearAuthData();
    }
  };

  const logout = async () => {
    try {
      setIsLoading(true);
      await authApi.logout();
    } catch (error) {
      console.error('Logout error:', error);
    } finally {
      await clearAuthData();
      setIsLoading(false);
    }
  };

  return (
    <AuthContext.Provider
      value={{
        isAuthenticated,
        user,
        login,
        logout,
        isLoading,
        refreshAuth,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}