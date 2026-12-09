/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import {
  AppConfig,
  AuditLog,
  EducationStage,
  Evaluation,
  Teacher,
  UserProfile,
  UserRole,
} from '../types';
import { EVALUATION_CRITERIA } from '../constants';

const STORAGE_KEYS = {
  CONFIG: 'awael_app_config',
  TEACHERS: 'awael_teachers',
  EVALUATIONS: 'awael_evaluations',
  USERS: 'awael_users',
  AUDIT_LOGS: 'awael_audit_logs',
  ACTIVE_USER_ID: 'awael_active_user_id',
};

export interface LocalTimestamp {
  seconds: number;
  nanoseconds: number;
  toDate: () => Date;
  toMillis: () => number;
  toJSON: () => { seconds: number; nanoseconds: number };
}

export function toMillisSafe(val: any): number {
  if (!val) return 0;
  if (typeof val === 'number') return val;
  if (typeof val === 'object') {
    if (typeof val.toMillis === 'function') return val.toMillis();
    if (typeof val.seconds === 'number') return val.seconds * 1000;
    if (typeof val._seconds === 'number') return val._seconds * 1000;
  }
  const parsed = new Date(val).getTime();
  return Number.isNaN(parsed) ? 0 : parsed;
}

export function toDateSafe(val: any): Date | null {
  if (!val) return null;
  if (val instanceof Date) return Number.isNaN(val.getTime()) ? null : val;
  if (typeof val === 'object' && typeof val.toDate === 'function') {
    return val.toDate();
  }
  const ms = toMillisSafe(val);
  return ms > 0 ? new Date(ms) : null;
}

export function makeTimestamp(dateInput?: Date | number | string | null): LocalTimestamp {
  const ms =
    dateInput instanceof Date
      ? dateInput.getTime()
      : typeof dateInput === 'number'
        ? dateInput
        : dateInput
          ? toMillisSafe(dateInput) || Date.now()
          : Date.now();

  const seconds = Math.floor(ms / 1000);
  const nanoseconds = (ms % 1000) * 1_000_000;

  return {
    seconds,
    nanoseconds,
    toDate: () => new Date(seconds * 1000),
    toMillis: () => seconds * 1000,
    toJSON: () => ({ seconds, nanoseconds }),
  };
}

function hydrateTimestamp(val: any): LocalTimestamp | undefined {
  if (!val) return undefined;
  const ms = toMillisSafe(val);
  if (!ms) return makeTimestamp(Date.now());
  return makeTimestamp(ms);
}

function hydrateRecord<T extends Record<string, any>>(item: T): T {
  const copy: any = { ...item };
  if ('createdAt' in copy && copy.createdAt) {
    copy.createdAt = hydrateTimestamp(copy.createdAt);
  }
  if ('updatedAt' in copy && copy.updatedAt) {
    copy.updatedAt = hydrateTimestamp(copy.updatedAt);
  }
  if ('timestamp' in copy && copy.timestamp) {
    copy.timestamp = hydrateTimestamp(copy.timestamp);
  }
  return copy as T;
}

export const DEFAULT_APP_CONFIG: AppConfig = {
  schoolName: 'مدارس الأوائل الأهلية',
  logoUrl: '',
  academicYear: '1446-1447',
  semester: 'الفصل الدراسي الثاني',
  academicYears: [
    { id: '1446-1447', label: '1446-1447', active: true, archived: false },
    { id: '1445-1446', label: '1445-1446', active: false, archived: false },
  ],
  criteria: EVALUATION_CRITERIA.map((c) => ({ ...c })),
  defaultEvaluatorId: 'public-admin',
  headerLeft: 'المملكة العربية السعودية\nوزارة التعليم\nإدارة التعليم بمحافظة ...',
  headerCenter: 'تقرير تقييم أداء معلم',
  headerRight: 'مدارس الأوائل الأهلية\nقسم الإشراف التربوي',
  footerText: 'تم استخراج هذا التقرير آلياً من نظام الأوائل لتقييم الأداء',
  reportTitle: 'استمارة الزيارة الصفية والتقييم الفني',
  tablePadding: 4,
  reportFontSize: 10,
  reportLineHeight: 1.5,
  marginTop: 15,
  marginBottom: 15,
  marginLeft: 10,
  marginRight: 10,
  showAiInPrint: true,
  orientation: 'portrait',
  footerFontSize: 8,
  footerAlignment: 'center',
  headerLeftAlign: 'left',
  headerCenterAlign: 'center',
  headerRightAlign: 'right',
  primaryColor: '#1e293b',
  secondaryColor: '#3b82f6',
  textColor: '#1e293b',
  borderColor: '#e2e8f0',
  aiReportPrompt: '',
};

export const DEFAULT_PUBLIC_ADMIN: UserProfile = {
  uid: 'public-admin',
  name: 'مدير النظام',
  email: 'admin@school.local',
  role: UserRole.ADMIN,
  stage: EducationStage.ALL,
  active: true,
  createdAt: makeTimestamp(),
};

function readJson<T>(key: string, fallback: T): T {
  if (typeof window === 'undefined') return fallback;
  try {
    const raw = window.localStorage.getItem(key);
    if (raw === null) return fallback;
    return JSON.parse(raw) as T;
  } catch (err) {
    console.error(`Failed to read localStorage key "${key}":`, err);
    return fallback;
  }
}

function writeJson<T>(key: string, value: T): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch (err) {
    console.error(`Failed to write localStorage key "${key}":`, err);
  }
}

function ensureInitialized(): void {
  if (typeof window === 'undefined') return;

  if (window.localStorage.getItem(STORAGE_KEYS.CONFIG) === null) {
    writeJson(STORAGE_KEYS.CONFIG, DEFAULT_APP_CONFIG);
  }

  if (window.localStorage.getItem(STORAGE_KEYS.USERS) === null) {
    const initialUsers: UserProfile[] = [
      DEFAULT_PUBLIC_ADMIN,
      {
        uid: 'supervisor-default',
        name: 'المشرف التربوي',
        email: 'supervisor@school.local',
        role: UserRole.SUPERVISOR,
        stage: EducationStage.ALL,
        active: true,
        createdAt: makeTimestamp(),
      },
    ];
    writeJson(STORAGE_KEYS.USERS, initialUsers);
  }

  if (window.localStorage.getItem(STORAGE_KEYS.TEACHERS) === null) {
    const now = makeTimestamp();
    const initialTeachers: Teacher[] = [
      {
        id: 'teacher-1',
        name: 'أحمد محمود العشري',
        employeeId: '100234',
        stage: EducationStage.PRIMARY,
        subject: 'اللغة العربية',
        active: true,
        createdAt: now,
        defaultEvaluatorId: 'public-admin',
      },
      {
        id: 'teacher-2',
        name: 'عمر عبد العزيز خلف',
        employeeId: '100456',
        stage: EducationStage.MIDDLE,
        subject: 'الرياضيات',
        active: true,
        createdAt: now,
        defaultEvaluatorId: 'public-admin',
      },
      {
        id: 'teacher-3',
        name: 'ياسر محمد جلال',
        employeeId: '100789',
        stage: EducationStage.SECONDARY,
        subject: 'الفيزياء',
        active: true,
        createdAt: now,
        defaultEvaluatorId: 'public-admin',
      },
    ];
    writeJson(STORAGE_KEYS.TEACHERS, initialTeachers);
  }

  if (window.localStorage.getItem(STORAGE_KEYS.EVALUATIONS) === null) {
    writeJson(STORAGE_KEYS.EVALUATIONS, []);
  }

  if (window.localStorage.getItem(STORAGE_KEYS.AUDIT_LOGS) === null) {
    writeJson(STORAGE_KEYS.AUDIT_LOGS, []);
  }
}

ensureInitialized();

export const localDb = {
  // Active public profile (no login required)
  getActiveProfile(): UserProfile {
    ensureInitialized();
    const users = this.getUsers();
    const savedId =
      typeof window !== 'undefined'
        ? window.localStorage.getItem(STORAGE_KEYS.ACTIVE_USER_ID)
        : null;
    if (savedId) {
      const matched = users.find((u) => u.uid === savedId && u.active !== false);
      if (matched) return matched;
    }
    const adminUser = users.find((u) => u.role === UserRole.ADMIN && u.active !== false);
    return adminUser || users[0] || DEFAULT_PUBLIC_ADMIN;
  },

  setActiveProfile(uid: string): UserProfile {
    if (typeof window !== 'undefined') {
      window.localStorage.setItem(STORAGE_KEYS.ACTIVE_USER_ID, uid);
    }
    return this.getActiveProfile();
  },

  // Config
  getConfig(): AppConfig {
    ensureInitialized();
    const stored = readJson<Partial<AppConfig>>(STORAGE_KEYS.CONFIG, {});
    return {
      ...DEFAULT_APP_CONFIG,
      ...stored,
      criteria:
        Array.isArray(stored.criteria) && stored.criteria.length > 0
          ? stored.criteria
          : DEFAULT_APP_CONFIG.criteria,
      academicYears:
        Array.isArray(stored.academicYears) && stored.academicYears.length > 0
          ? stored.academicYears
          : DEFAULT_APP_CONFIG.academicYears,
    };
  },

  saveConfig(updates: Partial<AppConfig>): AppConfig {
    const current = this.getConfig();
    const merged: AppConfig = {
      ...current,
      ...updates,
    };
    writeJson(STORAGE_KEYS.CONFIG, merged);
    return merged;
  },

  // Users
  getUsers(): UserProfile[] {
    ensureInitialized();
    const list = readJson<UserProfile[]>(STORAGE_KEYS.USERS, []);
    return list.map((u) => hydrateRecord(u));
  },

  addUser(userData: Omit<UserProfile, 'uid' | 'createdAt'> & { uid?: string }): UserProfile {
    const users = this.getUsers();
    const newUser: UserProfile = {
      ...userData,
      uid: userData.uid || `user_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
      active: userData.active !== undefined ? userData.active : true,
      createdAt: makeTimestamp(),
    };
    users.push(newUser);
    writeJson(STORAGE_KEYS.USERS, users);
    return hydrateRecord(newUser);
  },

  updateUser(uid: string, updates: Partial<UserProfile>): UserProfile | null {
    const users = this.getUsers();
    const idx = users.findIndex((u) => u.uid === uid);
    if (idx === -1) return null;
    users[idx] = { ...users[idx], ...updates, uid };
    writeJson(STORAGE_KEYS.USERS, users);
    return hydrateRecord(users[idx]);
  },

  deleteUser(uid: string): void {
    const users = this.getUsers().filter((u) => u.uid !== uid);
    writeJson(STORAGE_KEYS.USERS, users);
  },

  // Teachers
  getTeachers(): Teacher[] {
    ensureInitialized();
    const list = readJson<Teacher[]>(STORAGE_KEYS.TEACHERS, []);
    return list.map((t) => hydrateRecord(t));
  },

  addTeacher(teacherData: Omit<Teacher, 'id' | 'createdAt'> & { createdAt?: any }): Teacher {
    const teachers = this.getTeachers();
    const newTeacher: Teacher = {
      ...teacherData,
      id: `teacher_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
      createdAt: makeTimestamp(teacherData.createdAt),
    };
    teachers.push(newTeacher);
    writeJson(STORAGE_KEYS.TEACHERS, teachers);
    return hydrateRecord(newTeacher);
  },

  updateTeacher(id: string, updates: Partial<Teacher>): Teacher | null {
    const teachers = this.getTeachers();
    const idx = teachers.findIndex((t) => t.id === id);
    if (idx === -1) return null;
    teachers[idx] = { ...teachers[idx], ...updates, id };
    writeJson(STORAGE_KEYS.TEACHERS, teachers);
    return hydrateRecord(teachers[idx]);
  },

  deleteTeacherWithEvaluations(id: string): number {
    const teachers = this.getTeachers().filter((t) => t.id !== id);
    writeJson(STORAGE_KEYS.TEACHERS, teachers);

    const evals = this.getEvaluations();
    const removedCount = evals.filter((e) => e.teacherId === id).length;
    const remainingEvals = evals.filter((e) => e.teacherId !== id);
    writeJson(STORAGE_KEYS.EVALUATIONS, remainingEvals);
    return removedCount;
  },

  // Evaluations
  getEvaluations(): Evaluation[] {
    ensureInitialized();
    const list = readJson<Evaluation[]>(STORAGE_KEYS.EVALUATIONS, []);
    return list.map((e) => hydrateRecord(e));
  },

  addEvaluation(evalData: Omit<Evaluation, 'id'> & { createdAt?: any; updatedAt?: any }): Evaluation {
    const evals = this.getEvaluations();
    const now = makeTimestamp();
    const newEval: Evaluation = {
      ...evalData,
      id: `eval_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
      evidence: evalData.evidence || [],
      createdAt: evalData.createdAt ? makeTimestamp(evalData.createdAt) : now,
      updatedAt: evalData.updatedAt ? makeTimestamp(evalData.updatedAt) : now,
    };
    evals.unshift(newEval);
    writeJson(STORAGE_KEYS.EVALUATIONS, evals);
    return hydrateRecord(newEval);
  },

  updateEvaluation(id: string, updates: Partial<Evaluation>): Evaluation | null {
    const evals = this.getEvaluations();
    const idx = evals.findIndex((e) => e.id === id);
    if (idx === -1) return null;
    evals[idx] = {
      ...evals[idx],
      ...updates,
      id,
      updatedAt: makeTimestamp(),
    };
    writeJson(STORAGE_KEYS.EVALUATIONS, evals);
    return hydrateRecord(evals[idx]);
  },

  deleteEvaluation(id: string): void {
    const evals = this.getEvaluations().filter((e) => e.id !== id);
    writeJson(STORAGE_KEYS.EVALUATIONS, evals);
  },

  // Audit Logs
  getAuditLogs(): AuditLog[] {
    ensureInitialized();
    const list = readJson<AuditLog[]>(STORAGE_KEYS.AUDIT_LOGS, []);
    return list.map((l) => hydrateRecord(l));
  },

  addAuditLog(logData: Omit<AuditLog, 'id' | 'timestamp'>): AuditLog {
    const logs = this.getAuditLogs();
    const entry: AuditLog = {
      ...logData,
      id: `audit_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      timestamp: makeTimestamp(),
    };
    logs.unshift(entry);
    writeJson(STORAGE_KEYS.AUDIT_LOGS, logs.slice(0, 500));
    return hydrateRecord(entry);
  },

  // Backup / Restore / Reset
  exportBackupJson(): string {
    const payload = {
      exportedAt: new Date().toISOString(),
      version: '1.0',
      config: this.getConfig(),
      users: this.getUsers(),
      teachers: this.getTeachers(),
      evaluations: this.getEvaluations(),
      audit_logs: this.getAuditLogs(),
    };
    return JSON.stringify(payload, null, 2);
  },

  importBackupJson(jsonString: string): void {
    const parsed = JSON.parse(jsonString);
    if (!parsed || typeof parsed !== 'object') {
      throw new Error('ملف النسخة الاحتياطية غير صالح');
    }
    if (parsed.config) {
      writeJson(STORAGE_KEYS.CONFIG, { ...DEFAULT_APP_CONFIG, ...parsed.config });
    }
    if (Array.isArray(parsed.users) && parsed.users.length > 0) {
      writeJson(STORAGE_KEYS.USERS, parsed.users);
    }
    if (Array.isArray(parsed.teachers)) {
      writeJson(STORAGE_KEYS.TEACHERS, parsed.teachers);
    }
    if (Array.isArray(parsed.evaluations)) {
      writeJson(STORAGE_KEYS.EVALUATIONS, parsed.evaluations);
    }
    if (Array.isArray(parsed.audit_logs)) {
      writeJson(STORAGE_KEYS.AUDIT_LOGS, parsed.audit_logs);
    }
  },

  resetAllData(): void {
    writeJson(STORAGE_KEYS.TEACHERS, []);
    writeJson(STORAGE_KEYS.EVALUATIONS, []);
    writeJson(STORAGE_KEYS.AUDIT_LOGS, []);
  },
};
