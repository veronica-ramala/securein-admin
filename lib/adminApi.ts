import AsyncStorage from '@react-native-async-storage/async-storage';

const API_BASE_URL = 'http://10.31.21.35:5000/api';

interface ApiResponse<T> {
  success: boolean;
  data?: T;
  error?: string;
  message?: string;
}

class AdminApiClient {
  private baseURL: string;

  constructor() {
    this.baseURL = API_BASE_URL;
  }

  private async request<T>(
    endpoint: string,
    options: RequestInit = {}
  ): Promise<ApiResponse<T>> {
    try {
      const token = await AsyncStorage.getItem('accessToken');
      const headers: Record<string, string> = {
        'Content-Type': 'application/json',
        ...(options.headers as Record<string, string>),
      };

      if (token) {
        headers.Authorization = `Bearer ${token}`;
      }

      const response = await fetch(`${this.baseURL}/admin${endpoint}`, {
        ...options,
        headers,
      });

      const data = await response.json();

      if (!response.ok) {
        return {
          success: false,
          error: data.error || `HTTP ${response.status}`,
        };
      }

      return {
        success: true,
        data: data.data,
        message: data.message,
      };
    } catch (error) {
      console.error('API Error:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error',
      };
    }
  }

  getUsers(query?: { role?: string; status?: string; search?: string; page?: number; limit?: number }) {
    const params = new URLSearchParams();
    if (query) {
      Object.entries(query).forEach(([key, value]) => {
        if (value) params.append(key, String(value));
      });
    }
    return this.request(`/users?${params.toString()}`);
  }

  getUser(userId: string) {
    return this.request(`/users/${userId}`);
  }

  updateUserRole(userId: string, role: string) {
    return this.request(`/users/${userId}/role`, {
      method: 'PUT',
      body: JSON.stringify({ role }),
    });
  }

  updateUserStatus(userId: string, status: string) {
    return this.request(`/users/${userId}/status`, {
      method: 'PUT',
      body: JSON.stringify({ status }),
    });
  }

  forceLogoutUser(userId: string) {
    return this.request(`/users/${userId}/logout`, { method: 'POST' });
  }

  getPendingPasses(type?: 'visitor' | 'delivery' | 'cab' | 'all') {
    return this.request(`/passes/pending${type ? `?type=${type}` : ''}`);
  }

  approvePass(passId: string, passType: 'visitor' | 'delivery' | 'cab') {
    return this.request(`/passes/${passId}/approve`, {
      method: 'PUT',
      body: JSON.stringify({ passType }),
    });
  }

  rejectPass(passId: string, passType: 'visitor' | 'delivery' | 'cab') {
    return this.request(`/passes/${passId}/reject`, {
      method: 'PUT',
      body: JSON.stringify({ passType }),
    });
  }

  revokePass(passId: string, passType: 'visitor' | 'delivery' | 'cab') {
    return this.request(`/passes/${passId}/revoke`, {
      method: 'PUT',
      body: JSON.stringify({ passType }),
    });
  }

  getPassHistory(residentId: string, passType?: 'all' | 'visitor' | 'delivery' | 'cab') {
    return this.request(`/passes/history/${residentId}${passType ? `?passType=${passType}` : ''}`);
  }

  getPendingEvents(page?: number, limit?: number) {
    return this.request(`/events/pending${page ? `?page=${page}&limit=${limit || 20}` : ''}`);
  }

  getEvents(query?: { status?: string; category?: string; page?: number; limit?: number }) {
    const params = new URLSearchParams();
    if (query) {
      Object.entries(query).forEach(([key, value]) => {
        if (value) params.append(key, String(value));
      });
    }
    return this.request(`/events?${params.toString()}`);
  }

  getEvent(eventId: string) {
    return this.request(`/events/${eventId}`);
  }

  approveEvent(eventId: string) {
    return this.request(`/events/${eventId}/approve`, { method: 'PUT' });
  }

  rejectEvent(eventId: string, reason?: string) {
    return this.request(`/events/${eventId}/reject`, {
      method: 'PUT',
      body: JSON.stringify({ reason }),
    });
  }

  flagEvent(eventId: string, reason?: string) {
    return this.request(`/events/${eventId}/flag`, {
      method: 'PUT',
      body: JSON.stringify({ reason }),
    });
  }

  deleteEvent(eventId: string) {
    return this.request(`/events/${eventId}`, { method: 'DELETE' });
  }

  getFacilities() {
    return this.request('/facilities');
  }

  createFacility(data: any) {
    return this.request('/facilities', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  updateFacility(facilityId: string, data: any) {
    return this.request(`/facilities/${facilityId}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    });
  }

  deleteFacility(facilityId: string) {
    return this.request(`/facilities/${facilityId}`, { method: 'DELETE' });
  }

  getFacilityBookings(facilityId: string, query?: { page?: number; limit?: number; status?: string }) {
    const params = new URLSearchParams();
    if (query) {
      Object.entries(query).forEach(([key, value]) => {
        if (value) params.append(key, String(value));
      });
    }
    return this.request(`/facilities/${facilityId}/bookings?${params.toString()}`);
  }

  approveBooking(bookingId: string) {
    return this.request(`/facilities/bookings/${bookingId}/approve`, { method: 'PUT' });
  }

  cancelBooking(bookingId: string, reason?: string) {
    return this.request(`/facilities/bookings/${bookingId}/cancel`, {
      method: 'PUT',
      body: JSON.stringify({ reason }),
    });
  }

  getDashboardStats() {
    return this.request('/analytics/dashboard');
  }

  getUserStats() {
    return this.request('/analytics/users');
  }

  getPassStats() {
    return this.request('/analytics/passes');
  }

  getEventStats() {
    return this.request('/analytics/events');
  }

  getFacilityStats() {
    return this.request('/analytics/facilities');
  }

  getMarketplaceStats() {
    return this.request('/analytics/marketplace');
  }

  getTrendingData(days?: number) {
    return this.request(`/analytics/trending${days ? `?days=${days}` : ''}`);
  }
}

export const adminApi = new AdminApiClient();
