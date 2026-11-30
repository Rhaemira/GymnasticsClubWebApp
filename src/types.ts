export type AppTab = 'dashboard' | 'athletes' | 'coaches' | 'classes' | 'attendance';
export type SubView = 'none' | 'analytics' | 'settings' | 'enrollments';

export type AthleteLevel = 'Beginner' | 'Intermediate' | 'Advanced' | 'Elite';

export interface AdminUser {
  id: string;
  email: string;
}

export interface LoginResponse {
  token: string;
  expiresAt: string;
  user: AdminUser;
}

export interface Athlete {
  id: string;
  fullName: string;
  age: number;
  level: AthleteLevel;
}

export interface Coach {
  id: string;
  fullName: string;
  specialty: string;
}

export interface CoachReference {
  id: string;
  fullName: string;
}

export interface GymClass {
  id: string;
  name: string;
  capacity: number;
  coach: CoachReference;
}

export interface AthleteReference {
  id: string;
  fullName: string;
}

export interface ClassReference {
  id: string;
  name: string;
}

export interface Enrollment {
  id: string;
  athlete: AthleteReference;
  gymClass: ClassReference;
}

export interface Attendance {
  id: string;
  athlete: AthleteReference;
  gymClass: ClassReference;
  attendedOn: string;
}

export interface DashboardStats {
  totalAthletes: number;
  totalCoaches: number;
  totalClasses: number;
  totalEnrollments: number;
  totalAttendanceRecords: number;
}

export interface AnalyticsOverview {
  athletes: number;
  coaches: number;
  classes: number;
  enrollments: number;
  attendance: number;
}

export interface LevelCount {
  level: string;
  count: number;
}

export interface CoachWorkload {
  coach: string;
  classes: number;
}

export interface ClassUtilization {
  className: string;
  enrolled: number;
  capacity: number;
}

export interface AnalyticsResponse {
  overview: AnalyticsOverview;
  athleteLevels: LevelCount[];
  coachWorkload: CoachWorkload[];
  classUtilization: ClassUtilization[];
}
