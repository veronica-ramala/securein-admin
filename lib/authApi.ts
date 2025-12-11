import AsyncStorage from '@react-native-async-storage/async-storage';

const API_BASE_URL = 'http://10.31.21.35:5000/api';

interface LoginResponse {
  success: boolean;
  data?: {
    accessToken: string;
    user: {
      id: string;
      username: string;
      email: string;
      role: string;
      status: string;
    };
  };
  error?: string;
  message?: string;
}

class AuthApiClient {
  private baseURL: string;

  constructor() {
    this.baseURL = API_BASE_URL;
  }

  async login(username: string, password: string): Promise<LoginResponse> {
    try {
      const response = await fetch(`${this.baseURL}/auth/login`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ username, password }),
      });

      const data = await response.json();

      if (!response.ok) {
        return {
          success: false,
          error: data.error || data.message || `HTTP ${response.status}`,
        };
      }

      if (data.data?.accessToken) {
        await AsyncStorage.setItem('accessToken', data.data.accessToken);
      }

      return {
        success: true,
        data: data.data,
        message: data.message,
      };
    } catch (error) {
      console.error('Login API Error:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Login failed',
      };
    }
  }

  async logout(): Promise<{ success: boolean; error?: string }> {
    try {
      const token = await AsyncStorage.getItem('accessToken');

      const response = await fetch(`${this.baseURL}/auth/logout`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: token ? `Bearer ${token}` : '',
        },
      });

      if (response.ok) {
        await AsyncStorage.removeItem('accessToken');
      }

      return { success: response.ok };
    } catch (error) {
      console.error('Logout API Error:', error);
      await AsyncStorage.removeItem('accessToken');
      return { success: true };
    }
  }

  async refreshToken(): Promise<{ success: boolean; error?: string }> {
    try {
      const token = await AsyncStorage.getItem('accessToken');
      if (!token) {
        return { success: false, error: 'No token found' };
      }

      const response = await fetch(`${this.baseURL}/auth/refresh`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
      });

      const data = await response.json();

      if (!response.ok) {
        return {
          success: false,
          error: data.error || 'Token refresh failed',
        };
      }

      if (data.data?.accessToken) {
        await AsyncStorage.setItem('accessToken', data.data.accessToken);
      }

      return { success: true };
    } catch (error) {
      console.error('Token refresh API Error:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Token refresh failed',
      };
    }
  }
}

export const authApi = new AuthApiClient();
