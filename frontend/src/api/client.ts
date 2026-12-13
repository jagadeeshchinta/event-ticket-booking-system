import type {
  AuthResponse,
  BookingItem,
  EventFormValues,
  EventItem,
  EventSearchParams,
  User,
} from '../types';

const API_BASE = import.meta.env.VITE_API_URL ?? '/api';

export class ApiError extends Error {
  public readonly status: number;
  public readonly code?: string;

  constructor(message: string, status: number, code?: string) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

let authToken: string | null = null;

export function setApiToken(token: string | null): void {
  authToken = token;
}

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const headers = new Headers(options.headers);
  if (!headers.has('Content-Type') && options.body) {
    headers.set('Content-Type', 'application/json');
  }
  if (authToken) {
    headers.set('Authorization', `Bearer ${authToken}`);
  }

  const response = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers,
  });

  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    const fallbackMessage =
      response.status >= 500
        ? 'Backend API server is unreachable or returned an error. Ensure the backend is running on port 4000.'
        : `Request failed (${response.status})`;
    throw new ApiError(
      data.error ?? fallbackMessage,
      response.status,
      data.code,
    );
  }
  return data as T;
}

export const api = {
  auth: {
    register(payload: { name: string; email: string; password: string }): Promise<AuthResponse> {
      return request<AuthResponse>('/auth/register', {
        method: 'POST',
        body: JSON.stringify(payload),
      });
    },
    login(payload: { email: string; password: string }): Promise<AuthResponse> {
      return request<AuthResponse>('/auth/login', {
        method: 'POST',
        body: JSON.stringify(payload),
      });
    },
    me(): Promise<{ user: User }> {
      return request<{ user: User }>('/auth/me');
    },
  },

  events: {
    list(includePast = false): Promise<{ events: EventItem[] }> {
      const qs = includePast ? '?includePast=true' : '';
      return request<{ events: EventItem[] }>(`/events${qs}`);
    },
    search(params: EventSearchParams): Promise<{ events: EventItem[] }> {
      const searchParams = new URLSearchParams();
      if (params.q?.trim()) searchParams.set('q', params.q.trim());
      if (params.name?.trim()) searchParams.set('name', params.name.trim());
      if (params.venue?.trim()) searchParams.set('venue', params.venue.trim());
      if (params.category && params.category !== 'all') {
        searchParams.set('category', params.category);
      }
      if (params.startDate) {
        searchParams.set('startDate', new Date(params.startDate).toISOString());
      }
      if (params.endDate) {
        const end = new Date(params.endDate);
        end.setHours(23, 59, 59, 999);
        searchParams.set('endDate', end.toISOString());
      }
      if (params.minPrice?.trim()) searchParams.set('minPrice', params.minPrice.trim());
      if (params.maxPrice?.trim()) searchParams.set('maxPrice', params.maxPrice.trim());
      if (params.includePast) searchParams.set('includePast', 'true');

      const qs = searchParams.toString();
      return request<{ events: EventItem[] }>(`/events/search${qs ? `?${qs}` : ''}`);
    },
    create(payload: EventFormValues): Promise<{ event: EventItem }> {
      return request<{ event: EventItem }>('/events', {
        method: 'POST',
        body: JSON.stringify({
          ...payload,
          dateTime: new Date(payload.dateTime).toISOString(),
        }),
      });
    },
    update(id: string, payload: Partial<EventFormValues>): Promise<{ event: EventItem }> {
      const body: Record<string, unknown> = { ...payload };
      if (payload.dateTime) {
        body.dateTime = new Date(payload.dateTime).toISOString();
      }
      return request<{ event: EventItem }>(`/events/${id}`, {
        method: 'PUT',
        body: JSON.stringify(body),
      });
    },
    remove(id: string): Promise<{ message: string }> {
      return request<{ message: string }>(`/events/${id}`, {
        method: 'DELETE',
      });
    },
    book(id: string, tickets: number): Promise<{ booking: BookingItem; event: EventItem }> {
      return request<{ booking: BookingItem; event: EventItem }>(`/events/${id}/book`, {
        method: 'POST',
        body: JSON.stringify({ tickets }),
      });
    },
    addSeats(id: string, seats: number): Promise<{ event: EventItem }> {
      return request<{ event: EventItem }>(`/events/${id}/add-seats`, {
        method: 'POST',
        body: JSON.stringify({ seats }),
      });
    },
  },

  bookings: {
    myBookings(): Promise<{ bookings: BookingItem[] }> {
      return request<{ bookings: BookingItem[] }>('/bookings/me');
    },
    cancel(id: string): Promise<{ booking: BookingItem; event: EventItem }> {
      return request<{ booking: BookingItem; event: EventItem }>(`/bookings/${id}/cancel`, {
        method: 'POST',
      });
    },
  },
};
