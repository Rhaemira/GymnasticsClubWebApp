import type {
  AdminUser,
  AnalyticsResponse,
  Athlete,
  AthleteLevel,
  Attendance,
  Coach,
  DashboardStats,
  Enrollment,
  GymClass,
  LoginResponse,
} from './types';

const TOKEN_STORAGE_KEY = 'gymnastics_club_token';

export class ApiError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

export function getStoredToken(): string | null {
  try {
    return localStorage.getItem(TOKEN_STORAGE_KEY);
  } catch {
    return null;
  }
}

export function setStoredToken(token: string | null): void {
  try {
    if (token) {
      localStorage.setItem(TOKEN_STORAGE_KEY, token);
    } else {
      localStorage.removeItem(TOKEN_STORAGE_KEY);
    }
  } catch {
    // Ignore storage errors in restricted environments
  }
}

type UnauthorizedHandler = () => void;
let onUnauthorized: UnauthorizedHandler | null = null;

export function registerUnauthorizedHandler(handler: UnauthorizedHandler): void {
  onUnauthorized = handler;
}

async function request<T>(
  path: string,
  options: RequestInit = {},
  authenticated = true,
): Promise<T> {
  const headers = new Headers(options.headers);
  if (options.body && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }
  if (authenticated) {
    const token = getStoredToken();
    if (token) {
      headers.set('Authorization', `Bearer ${token}`);
    }
  }

  const res = await fetch(`/api${path}`, {
    ...options,
    headers,
  });

  if (res.status === 204) {
    return undefined as T;
  }

  const text = await res.text();
  let parsed: unknown = null;
  if (text) {
    try {
      parsed = JSON.parse(text);
    } catch {
      parsed = null;
    }
  }

  if (!res.ok) {
    if (res.status === 401 && authenticated && onUnauthorized) {
      onUnauthorized();
    }
    const reason =
      parsed && typeof parsed === 'object' && 'reason' in parsed && typeof (parsed as { reason: unknown }).reason === 'string'
        ? (parsed as { reason: string }).reason
        : `Request failed with status ${res.status}.`;
    throw new ApiError(res.status, reason);
  }

  return parsed as T;
}

export const api = {
  login(email: string, password: string): Promise<LoginResponse> {
    return request<LoginResponse>(
      '/auth/login',
      {
        method: 'POST',
        body: JSON.stringify({ email, password }),
      },
      false,
    );
  },

  me(): Promise<AdminUser> {
    return request<AdminUser>('/auth/me');
  },

  logout(): Promise<void> {
    return request<void>('/auth/logout', { method: 'POST' });
  },

  getReports(): Promise<DashboardStats> {
    return request<DashboardStats>('/reports');
  },

  getAnalytics(): Promise<AnalyticsResponse> {
    return request<AnalyticsResponse>('/analytics');
  },

  getAthletes(): Promise<Athlete[]> {
    return request<Athlete[]>('/athletes');
  },

  createAthlete(data: { fullName: string; age: number; level: AthleteLevel }): Promise<Athlete> {
    return request<Athlete>('/athletes', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  },

  updateAthlete(id: string, data: { fullName: string; age: number; level: AthleteLevel }): Promise<Athlete> {
    return request<Athlete>(`/athletes/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    });
  },

  deleteAthlete(id: string): Promise<void> {
    return request<void>(`/athletes/${id}`, { method: 'DELETE' });
  },

  getCoaches(): Promise<Coach[]> {
    return request<Coach[]>('/coaches');
  },

  createCoach(data: { fullName: string; specialty: string }): Promise<Coach> {
    return request<Coach>('/coaches', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  },

  updateCoach(id: string, data: { fullName: string; specialty: string }): Promise<Coach> {
    return request<Coach>(`/coaches/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    });
  },

  deleteCoach(id: string): Promise<void> {
    return request<void>(`/coaches/${id}`, { method: 'DELETE' });
  },

  getClasses(): Promise<GymClass[]> {
    return request<GymClass[]>('/classes');
  },

  createClass(data: { name: string; capacity: number; coach_id: string }): Promise<GymClass> {
    return request<GymClass>('/classes', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  },

  updateClass(id: string, data: { name: string; capacity: number; coach_id: string }): Promise<GymClass> {
    return request<GymClass>(`/classes/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    });
  },

  deleteClass(id: string): Promise<void> {
    return request<void>(`/classes/${id}`, { method: 'DELETE' });
  },

  getEnrollments(): Promise<Enrollment[]> {
    return request<Enrollment[]>('/enrollments');
  },

  createEnrollment(data: { athlete_id: string; class_id: string }): Promise<Enrollment> {
    return request<Enrollment>('/enrollments', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  },

  deleteEnrollment(id: string): Promise<void> {
    return request<void>(`/enrollments/${id}`, { method: 'DELETE' });
  },

  getAttendance(): Promise<Attendance[]> {
    return request<Attendance[]>('/attendance');
  },

  createAttendance(data: { athleteID: string; classID: string; attendedOn: string }): Promise<Attendance> {
    return request<Attendance>('/attendance', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  },

  updateAttendance(
    id: string,
    data: { athleteID: string; classID: string; attendedOn: string },
  ): Promise<Attendance> {
    return request<Attendance>(`/attendance/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    });
  },

  deleteAttendance(id: string): Promise<void> {
    return request<void>(`/attendance/${id}`, { method: 'DELETE' });
  },
};
