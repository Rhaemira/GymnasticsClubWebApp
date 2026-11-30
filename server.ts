import express from 'express';
import type { Request, Response, NextFunction } from 'express';
import crypto from 'node:crypto';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import bcrypt from 'bcryptjs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

type AthleteLevel = 'Beginner' | 'Intermediate' | 'Advanced' | 'Elite';

interface AdminUserRecord {
  id: string;
  email: string;
  passwordHash: string;
}

interface AccessTokenRecord {
  userID: string;
  tokenHash: string;
  expiresAt: number;
  revokedAt: number | null;
}

interface CoachRecord {
  id: string;
  fullName: string;
  specialty: string;
}

interface AthleteRecord {
  id: string;
  fullName: string;
  age: number;
  level: AthleteLevel;
}

interface ClassRecord {
  id: string;
  name: string;
  capacity: number;
  coachID: string;
}

interface EnrollmentRecord {
  id: string;
  athleteID: string;
  classID: string;
}

interface AttendanceRecord {
  id: string;
  athleteID: string;
  classID: string;
  attendedOn: string;
}

interface AuthenticatedRequest extends Request {
  adminUser?: AdminUserRecord;
  rawToken?: string;
}

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function isValidUUID(value: string | undefined): value is string {
  return typeof value === 'string' && UUID_REGEX.test(value);
}

function sha256Hex(raw: string): string {
  return crypto.createHash('sha256').update(raw, 'utf8').digest('hex');
}

function generateOpaqueToken(): string {
  return crypto.randomBytes(32).toString('base64url');
}

function validateName(value: unknown, field: string, max = 100): string {
  if (typeof value !== 'string') {
    throw new HttpError(400, `${field} must be a string.`);
  }
  const cleaned = value.trim();
  if (cleaned.length < 2 || cleaned.length > max) {
    throw new HttpError(
      400,
      `${field} must contain between 2 and ${max} non-whitespace characters.`,
    );
  }
  return cleaned;
}

function validateEmail(rawEmail: unknown): string {
  if (typeof rawEmail !== 'string') {
    throw new HttpError(400, 'Enter a valid email address.');
  }
  const email = rawEmail.trim().toLowerCase();
  if (email.length === 0 || Buffer.byteLength(email, 'utf8') > 254 || /\s/.test(email)) {
    throw new HttpError(400, 'Enter a valid email address.');
  }
  const parts = email.split('@');
  if (parts.length !== 2) {
    throw new HttpError(400, 'Enter a valid email address.');
  }
  const [local, domain] = parts;
  if (
    !local ||
    Buffer.byteLength(local, 'utf8') > 64 ||
    local.startsWith('.') ||
    local.endsWith('.') ||
    local.includes('..') ||
    !/^[a-zA-Z0-9.!#$%&'*+/=?^_`{|}~-]+$/.test(local)
  ) {
    throw new HttpError(400, 'Enter a valid email address.');
  }
  const labels = domain.split('.');
  if (
    labels.length < 2 ||
    labels.some(
      (label) =>
        !label ||
        Buffer.byteLength(label, 'utf8') > 63 ||
        label.startsWith('-') ||
        label.endsWith('-') ||
        !/^[a-zA-Z0-9-]+$/.test(label),
    )
  ) {
    throw new HttpError(400, 'Enter a valid email address.');
  }
  return email;
}

function validatePassword(rawPassword: unknown): string {
  if (typeof rawPassword !== 'string') {
    throw new HttpError(400, 'Password must contain between 1 and 72 UTF-8 bytes.');
  }
  const byteLen = Buffer.byteLength(rawPassword, 'utf8');
  if (byteLen < 1 || byteLen > 72) {
    throw new HttpError(400, 'Password must contain between 1 and 72 UTF-8 bytes.');
  }
  return rawPassword;
}

function validateAthleteLevel(value: unknown): AthleteLevel {
  if (typeof value !== 'string') {
    throw new HttpError(400, 'Athlete level must be Beginner, Intermediate, Advanced, or Elite.');
  }
  switch (value.trim().toLowerCase()) {
    case 'beginner':
      return 'Beginner';
    case 'intermediate':
      return 'Intermediate';
    case 'advanced':
      return 'Advanced';
    case 'elite':
      return 'Elite';
    default:
      throw new HttpError(400, 'Athlete level must be Beginner, Intermediate, Advanced, or Elite.');
  }
}

class HttpError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

// Rolling 60-second login rate limiter (5 failed attempts per IP or account)
const loginAttempts = new Map<string, number[]>();
const RATE_LIMIT_WINDOW_MS = 60_000;
const RATE_LIMIT_MAX_FAILURES = 5;

function pruneAttempts(key: string, now: number): number[] {
  const recent = (loginAttempts.get(key) ?? []).filter((ts) => now - ts < RATE_LIMIT_WINDOW_MS);
  if (recent.length > 0) {
    loginAttempts.set(key, recent);
  } else {
    loginAttempts.delete(key);
  }
  return recent;
}

function isRateLimited(keys: string[], now: number): boolean {
  return keys.some((key) => pruneAttempts(key, now).length >= RATE_LIMIT_MAX_FAILURES);
}

function recordLoginFailure(keys: string[], now: number): void {
  for (const key of keys) {
    const recent = pruneAttempts(key, now);
    recent.push(now);
    loginAttempts.set(key, recent);
  }
}

function clearAccountLoginFailures(accountKey: string): void {
  loginAttempts.delete(accountKey);
}

// In-memory system of record seeded from Seed.swift + sample club records
const adminUsers = new Map<string, AdminUserRecord>();
const accessTokens = new Map<string, AccessTokenRecord>();
const coaches = new Map<string, CoachRecord>();
const athletes = new Map<string, AthleteRecord>();
const classes = new Map<string, ClassRecord>();
const enrollments = new Map<string, EnrollmentRecord>();
const attendanceRecords = new Map<string, AttendanceRecord>();

function seedInitialData(): void {
  const defaultEmail = (process.env.ADMIN_EMAIL || 'admin@gymnasticsclub.local').trim().toLowerCase();
  const defaultPassword = process.env.ADMIN_INITIAL_PASSWORD || 'AdminPassword123!';
  const adminID = crypto.randomUUID();
  adminUsers.set(adminID, {
    id: adminID,
    email: defaultEmail,
    passwordHash: bcrypt.hashSync(defaultPassword, 10),
  });

  // Coaches (includes Sara Ahmadi from Seed.swift)
  const coachSara: CoachRecord = {
    id: crypto.randomUUID(),
    fullName: 'Sara Ahmadi',
    specialty: 'Artistic Gymnastics',
  };
  const coachElena: CoachRecord = {
    id: crypto.randomUUID(),
    fullName: 'Elena Rostova',
    specialty: 'Vault & Uneven Bars',
  };
  const coachMarcus: CoachRecord = {
    id: crypto.randomUUID(),
    fullName: 'Marcus Vance',
    specialty: 'Tumbling & Floor Mobility',
  };
  coaches.set(coachSara.id, coachSara);
  coaches.set(coachElena.id, coachElena);
  coaches.set(coachMarcus.id, coachMarcus);

  // Athletes (includes Amirali & Reza from Seed.swift)
  const athleteAmirali: AthleteRecord = {
    id: crypto.randomUUID(),
    fullName: 'Amirali',
    age: 21,
    level: 'Advanced',
  };
  const athleteReza: AthleteRecord = {
    id: crypto.randomUUID(),
    fullName: 'Reza',
    age: 18,
    level: 'Beginner',
  };
  const athleteMaya: AthleteRecord = {
    id: crypto.randomUUID(),
    fullName: 'Maya Lin',
    age: 16,
    level: 'Elite',
  };
  const athleteNoah: AthleteRecord = {
    id: crypto.randomUUID(),
    fullName: 'Noah Brooks',
    age: 13,
    level: 'Intermediate',
  };
  const athleteSofia: AthleteRecord = {
    id: crypto.randomUUID(),
    fullName: 'Sofia Alvarez',
    age: 17,
    level: 'Advanced',
  };
  const athleteLiam: AthleteRecord = {
    id: crypto.randomUUID(),
    fullName: 'Liam Patel',
    age: 10,
    level: 'Beginner',
  };

  for (const a of [athleteAmirali, athleteReza, athleteMaya, athleteNoah, athleteSofia, athleteLiam]) {
    athletes.set(a.id, a);
  }

  // Classes (includes Advanced Floor from Seed.swift)
  const classFloor: ClassRecord = {
    id: crypto.randomUUID(),
    name: 'Advanced Floor',
    capacity: 15,
    coachID: coachSara.id,
  };
  const classBars: ClassRecord = {
    id: crypto.randomUUID(),
    name: 'Uneven Bars & Vault',
    capacity: 10,
    coachID: coachElena.id,
  };
  const classTumbling: ClassRecord = {
    id: crypto.randomUUID(),
    name: 'Foundations Tumbling',
    capacity: 12,
    coachID: coachMarcus.id,
  };
  const classElite: ClassRecord = {
    id: crypto.randomUUID(),
    name: 'Elite Competition Prep',
    capacity: 8,
    coachID: coachSara.id,
  };

  for (const c of [classFloor, classBars, classTumbling, classElite]) {
    classes.set(c.id, c);
  }

  // Enrollments (includes Amirali + Reza in Advanced Floor from Seed.swift)
  const seedEnrollments: Array<[AthleteRecord, ClassRecord]> = [
    [athleteAmirali, classFloor],
    [athleteReza, classFloor],
    [athleteSofia, classFloor],
    [athleteMaya, classElite],
    [athleteAmirali, classElite],
    [athleteMaya, classBars],
    [athleteSofia, classBars],
    [athleteNoah, classTumbling],
    [athleteLiam, classTumbling],
    [athleteReza, classTumbling],
  ];

  for (const [a, c] of seedEnrollments) {
    const id = crypto.randomUUID();
    enrollments.set(id, { id, athleteID: a.id, classID: c.id });
  }

  // Attendance records spanning today, this week, and earlier this month
  const now = Date.now();
  const hour = 3_600_000;
  const day = 24 * hour;
  const seedAttendance: Array<[AthleteRecord, ClassRecord, number]> = [
    [athleteAmirali, classFloor, now - 2 * hour],
    [athleteSofia, classFloor, now - 3 * hour],
    [athleteMaya, classElite, now - 5 * hour],
    [athleteNoah, classTumbling, now - 1 * day],
    [athleteReza, classFloor, now - 2 * day],
    [athleteLiam, classTumbling, now - 3 * day],
    [athleteMaya, classBars, now - 4 * day],
    [athleteAmirali, classElite, now - 6 * day],
    [athleteSofia, classBars, now - 9 * day],
    [athleteReza, classTumbling, now - 12 * day],
  ];

  for (const [a, c, ts] of seedAttendance) {
    const id = crypto.randomUUID();
    attendanceRecords.set(id, {
      id,
      athleteID: a.id,
      classID: c.id,
      attendedOn: new Date(ts).toISOString(),
    });
  }
}

seedInitialData();

function serializeClass(c: ClassRecord) {
  const coach = coaches.get(c.coachID);
  return {
    id: c.id,
    name: c.name,
    capacity: c.capacity,
    coach: {
      id: coach?.id ?? c.coachID,
      fullName: coach?.fullName ?? 'Unassigned Coach',
    },
  };
}

function serializeEnrollment(e: EnrollmentRecord) {
  const athlete = athletes.get(e.athleteID);
  const gymClass = classes.get(e.classID);
  return {
    id: e.id,
    athlete: {
      id: athlete?.id ?? e.athleteID,
      fullName: athlete?.fullName ?? 'Unknown Athlete',
    },
    gymClass: {
      id: gymClass?.id ?? e.classID,
      name: gymClass?.name ?? 'Unknown Class',
    },
  };
}

function serializeAttendance(r: AttendanceRecord) {
  const athlete = athletes.get(r.athleteID);
  const gymClass = classes.get(r.classID);
  return {
    id: r.id,
    athlete: {
      id: athlete?.id ?? r.athleteID,
      fullName: athlete?.fullName ?? 'Unknown Athlete',
    },
    gymClass: {
      id: gymClass?.id ?? r.classID,
      name: gymClass?.name ?? 'Unknown Class',
    },
    attendedOn: r.attendedOn,
  };
}

function requireAuth(req: AuthenticatedRequest, res: Response, next: NextFunction): void {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    res.status(401).json({ error: true, reason: 'Missing or invalid bearer token.' });
    return;
  }
  const rawToken = authHeader.slice('Bearer '.length).trim();
  if (!rawToken) {
    res.status(401).json({ error: true, reason: 'Missing or invalid bearer token.' });
    return;
  }
  const digest = sha256Hex(rawToken);
  const tokenRecord = accessTokens.get(digest);
  const now = Date.now();
  if (!tokenRecord || tokenRecord.revokedAt !== null || tokenRecord.expiresAt <= now) {
    res.status(401).json({ error: true, reason: 'Session has expired or been revoked.' });
    return;
  }
  const user = adminUsers.get(tokenRecord.userID);
  if (!user) {
    res.status(401).json({ error: true, reason: 'Administrator account not found.' });
    return;
  }
  req.adminUser = user;
  req.rawToken = rawToken;
  next();
}

function createApiRouter() {
  const api = express.Router();
  api.use(express.json());

  api.get('/health', (_req, res) => {
    res.json({ status: 'ok', database: 'ready' });
  });

  // Public auth login
  api.post('/auth/login', async (req, res, next) => {
    try {
      const email = validateEmail(req.body?.email);
      const password = validatePassword(req.body?.password);

      const clientIP = req.ip || req.socket.remoteAddress || 'unknown';
      const ipKey = `ip:${clientIP}`;
      const accountKey = `account:${email}`;
      const keys = [ipKey, accountKey];
      const now = Date.now();

      if (isRateLimited(keys, now)) {
        throw new HttpError(429, 'Too many login attempts. Try again later.');
      }

      let foundUser: AdminUserRecord | undefined;
      for (const user of adminUsers.values()) {
        if (user.email === email) {
          foundUser = user;
          break;
        }
      }

      let passwordMatches = false;
      if (foundUser) {
        passwordMatches = await bcrypt.compare(password, foundUser.passwordHash);
      } else {
        await bcrypt.hash(password, 10);
      }

      if (!foundUser || !passwordMatches) {
        recordLoginFailure(keys, now);
        throw new HttpError(401, 'Email or password is incorrect.');
      }

      clearAccountLoginFailures(accountKey);

      const parsedTTL = Number.parseInt(process.env.AUTH_TOKEN_TTL_SECONDS || '43200', 10);
      const ttlSeconds = Number.isFinite(parsedTTL) && parsedTTL >= 900 && parsedTTL <= 86400 ? parsedTTL : 43200;

      // Opportunistically prune expired/revoked tokens
      for (const [hash, token] of accessTokens.entries()) {
        if (token.expiresAt <= now || token.revokedAt !== null) {
          accessTokens.delete(hash);
        }
      }

      const rawToken = generateOpaqueToken();
      const expiresAtMs = now + ttlSeconds * 1000;
      accessTokens.set(sha256Hex(rawToken), {
        userID: foundUser.id,
        tokenHash: sha256Hex(rawToken),
        expiresAt: expiresAtMs,
        revokedAt: null,
      });

      res.json({
        token: rawToken,
        expiresAt: new Date(expiresAtMs).toISOString(),
        user: {
          id: foundUser.id,
          email: foundUser.email,
        },
      });
    } catch (err) {
      next(err);
    }
  });

  // Protected routes
  api.use(requireAuth);

  api.get('/auth/me', (req: AuthenticatedRequest, res) => {
    res.json({
      id: req.adminUser!.id,
      email: req.adminUser!.email,
    });
  });

  api.post('/auth/logout', (req: AuthenticatedRequest, res) => {
    if (req.rawToken) {
      const tokenRecord = accessTokens.get(sha256Hex(req.rawToken));
      if (tokenRecord) {
        tokenRecord.revokedAt = Date.now();
      }
    }
    res.status(204).end();
  });

  // Coaches
  api.get('/coaches', (_req, res) => {
    res.json(Array.from(coaches.values()));
  });

  api.post('/coaches', (req, res, next) => {
    try {
      const fullName = validateName(req.body?.fullName, 'Coach name');
      const specialty = validateName(req.body?.specialty, 'Coach specialty');
      const duplicate = Array.from(coaches.values()).some(
        (c) => c.fullName.toLowerCase() === fullName.toLowerCase(),
      );
      if (duplicate) {
        throw new HttpError(409, 'A coach with this name already exists.');
      }
      const coach: CoachRecord = { id: crypto.randomUUID(), fullName, specialty };
      coaches.set(coach.id, coach);
      res.json(coach);
    } catch (err) {
      next(err);
    }
  });

  api.put('/coaches/:coachID', (req, res, next) => {
    try {
      const { coachID } = req.params;
      if (!isValidUUID(coachID)) {
        throw new HttpError(400, 'Invalid coach identifier.');
      }
      const coach = coaches.get(coachID);
      if (!coach) {
        throw new HttpError(404, 'Coach was not found.');
      }
      const fullName = validateName(req.body?.fullName, 'Coach name');
      const specialty = validateName(req.body?.specialty, 'Coach specialty');
      const duplicate = Array.from(coaches.values()).some(
        (c) => c.id !== coachID && c.fullName.toLowerCase() === fullName.toLowerCase(),
      );
      if (duplicate) {
        throw new HttpError(409, 'A coach with this name already exists.');
      }
      coach.fullName = fullName;
      coach.specialty = specialty;
      res.json(coach);
    } catch (err) {
      next(err);
    }
  });

  api.delete('/coaches/:coachID', (req, res, next) => {
    try {
      const { coachID } = req.params;
      if (!isValidUUID(coachID)) {
        throw new HttpError(400, 'Invalid coach identifier.');
      }
      if (!coaches.has(coachID)) {
        throw new HttpError(404, 'Coach was not found.');
      }
      const coachClassIDs = new Set(
        Array.from(classes.values())
          .filter((c) => c.coachID === coachID)
          .map((c) => c.id),
      );
      for (const [id, r] of attendanceRecords.entries()) {
        if (coachClassIDs.has(r.classID)) attendanceRecords.delete(id);
      }
      for (const [id, e] of enrollments.entries()) {
        if (coachClassIDs.has(e.classID)) enrollments.delete(id);
      }
      for (const classID of coachClassIDs) {
        classes.delete(classID);
      }
      coaches.delete(coachID);
      res.status(200).json({ ok: true });
    } catch (err) {
      next(err);
    }
  });

  // Athletes
  api.get('/athletes', (_req, res) => {
    res.json(Array.from(athletes.values()));
  });

  api.post('/athletes', (req, res, next) => {
    try {
      const fullName = validateName(req.body?.fullName, 'Athlete name');
      const age = req.body?.age;
      if (!Number.isInteger(age) || age < 1 || age > 120) {
        throw new HttpError(400, 'Athlete age must be between 1 and 120.');
      }
      const level = validateAthleteLevel(req.body?.level);
      const athlete: AthleteRecord = { id: crypto.randomUUID(), fullName, age, level };
      athletes.set(athlete.id, athlete);
      res.json(athlete);
    } catch (err) {
      next(err);
    }
  });

  api.put('/athletes/:athleteID', (req, res, next) => {
    try {
      const { athleteID } = req.params;
      if (!isValidUUID(athleteID)) {
        throw new HttpError(400, 'Invalid athlete identifier.');
      }
      const athlete = athletes.get(athleteID);
      if (!athlete) {
        throw new HttpError(404, 'Athlete was not found.');
      }
      const fullName = validateName(req.body?.fullName, 'Athlete name');
      const age = req.body?.age;
      if (!Number.isInteger(age) || age < 1 || age > 120) {
        throw new HttpError(400, 'Athlete age must be between 1 and 120.');
      }
      const level = validateAthleteLevel(req.body?.level);
      athlete.fullName = fullName;
      athlete.age = age;
      athlete.level = level;
      res.json(athlete);
    } catch (err) {
      next(err);
    }
  });

  api.delete('/athletes/:athleteID', (req, res, next) => {
    try {
      const { athleteID } = req.params;
      if (!isValidUUID(athleteID)) {
        throw new HttpError(400, 'Invalid athlete identifier.');
      }
      if (!athletes.has(athleteID)) {
        throw new HttpError(404, 'Athlete was not found.');
      }
      for (const [id, e] of enrollments.entries()) {
        if (e.athleteID === athleteID) enrollments.delete(id);
      }
      for (const [id, r] of attendanceRecords.entries()) {
        if (r.athleteID === athleteID) attendanceRecords.delete(id);
      }
      athletes.delete(athleteID);
      res.status(200).json({ ok: true });
    } catch (err) {
      next(err);
    }
  });

  // Classes
  api.get('/classes', (_req, res) => {
    res.json(Array.from(classes.values()).map(serializeClass));
  });

  api.post('/classes', (req, res, next) => {
    try {
      const name = validateName(req.body?.name, 'Class name');
      const capacity = req.body?.capacity;
      const coachID = req.body?.coach_id;
      if (!Number.isInteger(capacity) || capacity < 1 || capacity > 500) {
        throw new HttpError(400, 'Class capacity must be between 1 and 500.');
      }
      if (!isValidUUID(coachID) || !coaches.has(coachID)) {
        throw new HttpError(404, 'Coach was not found.');
      }
      const gymClass: ClassRecord = {
        id: crypto.randomUUID(),
        name,
        capacity,
        coachID,
      };
      classes.set(gymClass.id, gymClass);
      res.json(serializeClass(gymClass));
    } catch (err) {
      next(err);
    }
  });

  api.put('/classes/:classID', (req, res, next) => {
    try {
      const { classID } = req.params;
      if (!isValidUUID(classID)) {
        throw new HttpError(400, 'Invalid class identifier.');
      }
      const gymClass = classes.get(classID);
      if (!gymClass) {
        throw new HttpError(404, 'Class was not found.');
      }
      const name = validateName(req.body?.name, 'Class name');
      const capacity = req.body?.capacity;
      const coachID = req.body?.coach_id;
      if (!Number.isInteger(capacity) || capacity < 1 || capacity > 500) {
        throw new HttpError(400, 'Class capacity must be between 1 and 500.');
      }
      if (!isValidUUID(coachID) || !coaches.has(coachID)) {
        throw new HttpError(404, 'Coach was not found.');
      }
      const currentEnrolled = Array.from(enrollments.values()).filter(
        (e) => e.classID === classID,
      ).length;
      if (capacity < currentEnrolled) {
        throw new HttpError(409, 'Class capacity cannot be lower than its current enrollment.');
      }
      gymClass.name = name;
      gymClass.capacity = capacity;
      gymClass.coachID = coachID;
      res.json(serializeClass(gymClass));
    } catch (err) {
      next(err);
    }
  });

  api.delete('/classes/:classID', (req, res, next) => {
    try {
      const { classID } = req.params;
      if (!isValidUUID(classID)) {
        throw new HttpError(400, 'Invalid class identifier.');
      }
      if (!classes.has(classID)) {
        throw new HttpError(404, 'Class was not found.');
      }
      for (const [id, r] of attendanceRecords.entries()) {
        if (r.classID === classID) attendanceRecords.delete(id);
      }
      for (const [id, e] of enrollments.entries()) {
        if (e.classID === classID) enrollments.delete(id);
      }
      classes.delete(classID);
      res.status(200).json({ ok: true });
    } catch (err) {
      next(err);
    }
  });

  // Enrollments
  api.get('/enrollments', (_req, res) => {
    res.json(Array.from(enrollments.values()).map(serializeEnrollment));
  });

  api.post('/enrollments', (req, res, next) => {
    try {
      const athleteID = req.body?.athlete_id;
      const classID = req.body?.class_id;
      if (!isValidUUID(athleteID) || !athletes.has(athleteID)) {
        throw new HttpError(404, 'Athlete was not found.');
      }
      const gymClass = isValidUUID(classID) ? classes.get(classID) : undefined;
      if (!gymClass) {
        throw new HttpError(404, 'Class was not found.');
      }
      const duplicate = Array.from(enrollments.values()).some(
        (e) => e.athleteID === athleteID && e.classID === classID,
      );
      if (duplicate) {
        throw new HttpError(409, 'This athlete is already enrolled in the class.');
      }
      const enrolledCount = Array.from(enrollments.values()).filter(
        (e) => e.classID === classID,
      ).length;
      if (enrolledCount >= gymClass.capacity) {
        throw new HttpError(409, 'This class has reached its capacity.');
      }
      const record: EnrollmentRecord = {
        id: crypto.randomUUID(),
        athleteID,
        classID,
      };
      enrollments.set(record.id, record);
      res.json(serializeEnrollment(record));
    } catch (err) {
      next(err);
    }
  });

  api.delete('/enrollments/:enrollmentID', (req, res, next) => {
    try {
      const { enrollmentID } = req.params;
      if (!isValidUUID(enrollmentID)) {
        throw new HttpError(400, 'Invalid enrollment identifier.');
      }
      if (!enrollments.has(enrollmentID)) {
        throw new HttpError(404, 'Enrollment was not found.');
      }
      enrollments.delete(enrollmentID);
      res.status(200).json({ ok: true });
    } catch (err) {
      next(err);
    }
  });

  // Attendance
  api.get('/attendance', (_req, res) => {
    const list = Array.from(attendanceRecords.values())
      .sort((a, b) => Date.parse(b.attendedOn) - Date.parse(a.attendedOn))
      .map(serializeAttendance);
    res.json(list);
  });

  api.post('/attendance', (req, res, next) => {
    try {
      const athleteID = req.body?.athleteID;
      const classID = req.body?.classID;
      const attendedOnRaw = req.body?.attendedOn;
      if (!isValidUUID(athleteID) || !athletes.has(athleteID)) {
        throw new HttpError(404, 'Athlete was not found.');
      }
      if (!isValidUUID(classID) || !classes.has(classID)) {
        throw new HttpError(404, 'Class was not found.');
      }
      const parsedDate = typeof attendedOnRaw === 'string' ? Date.parse(attendedOnRaw) : Number.NaN;
      if (!Number.isFinite(parsedDate)) {
        throw new HttpError(400, 'Enter a valid attendance date.');
      }
      if (parsedDate > Date.now() + 300_000) {
        throw new HttpError(400, 'Attendance date cannot be in the future.');
      }
      const normalizedIso = new Date(parsedDate).toISOString();
      const duplicate = Array.from(attendanceRecords.values()).some(
        (r) =>
          r.athleteID === athleteID &&
          r.classID === classID &&
          r.attendedOn === normalizedIso,
      );
      if (duplicate) {
        throw new HttpError(
          409,
          'An attendance record already exists for this athlete, class and timestamp.',
        );
      }
      const record: AttendanceRecord = {
        id: crypto.randomUUID(),
        athleteID,
        classID,
        attendedOn: normalizedIso,
      };
      attendanceRecords.set(record.id, record);
      res.json(serializeAttendance(record));
    } catch (err) {
      next(err);
    }
  });

  api.put('/attendance/:attendanceID', (req, res, next) => {
    try {
      const { attendanceID } = req.params;
      if (!isValidUUID(attendanceID)) {
        throw new HttpError(400, 'Invalid attendance identifier.');
      }
      const record = attendanceRecords.get(attendanceID);
      if (!record) {
        throw new HttpError(404, 'Attendance record was not found.');
      }
      const athleteID = req.body?.athleteID;
      const classID = req.body?.classID;
      const attendedOnRaw = req.body?.attendedOn;
      if (!isValidUUID(athleteID) || !athletes.has(athleteID)) {
        throw new HttpError(404, 'Athlete was not found.');
      }
      if (!isValidUUID(classID) || !classes.has(classID)) {
        throw new HttpError(404, 'Class was not found.');
      }
      const parsedDate = typeof attendedOnRaw === 'string' ? Date.parse(attendedOnRaw) : Number.NaN;
      if (!Number.isFinite(parsedDate)) {
        throw new HttpError(400, 'Enter a valid attendance date.');
      }
      if (parsedDate > Date.now() + 300_000) {
        throw new HttpError(400, 'Attendance date cannot be in the future.');
      }
      const normalizedIso = new Date(parsedDate).toISOString();
      const duplicate = Array.from(attendanceRecords.values()).some(
        (r) =>
          r.id !== attendanceID &&
          r.athleteID === athleteID &&
          r.classID === classID &&
          r.attendedOn === normalizedIso,
      );
      if (duplicate) {
        throw new HttpError(
          409,
          'An attendance record already exists for this athlete, class and timestamp.',
        );
      }
      record.athleteID = athleteID;
      record.classID = classID;
      record.attendedOn = normalizedIso;
      res.json(serializeAttendance(record));
    } catch (err) {
      next(err);
    }
  });

  api.delete('/attendance/:attendanceID', (req, res, next) => {
    try {
      const { attendanceID } = req.params;
      if (!isValidUUID(attendanceID)) {
        throw new HttpError(400, 'Invalid attendance identifier.');
      }
      if (!attendanceRecords.has(attendanceID)) {
        throw new HttpError(404, 'Attendance record was not found.');
      }
      attendanceRecords.delete(attendanceID);
      res.status(200).json({ ok: true });
    } catch (err) {
      next(err);
    }
  });

  // Reports
  api.get('/reports', (_req, res) => {
    res.json({
      totalAthletes: athletes.size,
      totalCoaches: coaches.size,
      totalClasses: classes.size,
      totalEnrollments: enrollments.size,
      totalAttendanceRecords: attendanceRecords.size,
    });
  });

  // Analytics
  api.get('/analytics', (_req, res) => {
    const levelOrder: Record<string, number> = {
      Beginner: 0,
      Intermediate: 1,
      Advanced: 2,
      Elite: 3,
    };
    const levelMap = new Map<string, number>();
    for (const athlete of athletes.values()) {
      levelMap.set(athlete.level, (levelMap.get(athlete.level) ?? 0) + 1);
    }
    const athleteLevels = Array.from(levelMap.entries())
      .map(([level, count]) => ({ level, count }))
      .sort((a, b) => (levelOrder[a.level] ?? 99) - (levelOrder[b.level] ?? 99));

    const coachWorkload = Array.from(coaches.values())
      .map((coach) => ({
        coach: coach.fullName,
        classes: Array.from(classes.values()).filter((c) => c.coachID === coach.id).length,
      }))
      .sort((a, b) => a.coach.localeCompare(b.coach));

    const classUtilization = Array.from(classes.values())
      .map((gymClass) => ({
        className: gymClass.name,
        enrolled: Array.from(enrollments.values()).filter((e) => e.classID === gymClass.id).length,
        capacity: gymClass.capacity,
      }))
      .sort((a, b) => a.className.localeCompare(b.className));

    res.json({
      overview: {
        athletes: athletes.size,
        coaches: coaches.size,
        classes: classes.size,
        enrollments: enrollments.size,
        attendance: attendanceRecords.size,
      },
      athleteLevels,
      coachWorkload,
      classUtilization,
    });
  });

  // Legacy dashboard endpoint
  api.get('/dashboard', (_req, res) => {
    const payload = Array.from(coaches.values()).map((coach) => ({
      coach: coach.fullName,
      classes: Array.from(classes.values())
        .filter((c) => c.coachID === coach.id)
        .map((c) => ({ name: c.name, capacity: c.capacity })),
    }));
    res.json(payload);
  });

  api.use((err: unknown, _req: Request, res: Response, _next: NextFunction) => {
    if (err instanceof HttpError) {
      res.status(err.status).json({ error: true, reason: err.message });
      return;
    }
    console.error('Unhandled API error:', err);
    res.status(500).json({ error: true, reason: 'Unexpected server error.' });
  });

  return api;
}

async function startServer() {
  const app = express();
  app.set('trust proxy', false);

  app.get('/health', (_req, res) => {
    res.json({ status: 'ok', database: 'ready' });
  });

  app.use('/api', createApiRouter());

  if (process.env.NODE_ENV === 'production') {
    const distDir = path.join(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  } else {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true, hmr: false, ws: false },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  const port = Number.parseInt(process.env.PORT || '3000', 10) || 3000;
  app.listen(port, '0.0.0.0', () => {
    console.log(`Gymnastics Club server listening on http://0.0.0.0:${port}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
