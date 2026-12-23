import { cert, getApps, initializeApp, App } from 'firebase-admin/app';
import { getFirestore, Firestore } from 'firebase-admin/firestore';
import { getAuth, Auth } from 'firebase-admin/auth';

let adminApp: App | null = null;

function loadServiceAccount() {
  const rawJson = process.env.FIREBASE_SERVICE_ACCOUNT_JSON;
  if (rawJson && rawJson.trim().startsWith('{')) {
    try {
      return JSON.parse(rawJson);
    } catch {
      return null;
    }
  }
  const projectId = process.env.FIREBASE_PROJECT_ID || process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID;
  const clientEmail = process.env.FIREBASE_CLIENT_EMAIL;
  const privateKey = process.env.FIREBASE_PRIVATE_KEY?.replace(/\\n/g, '\n');
  if (projectId && clientEmail && privateKey) {
    return { projectId, clientEmail, privateKey };
  }
  return null;
}

export function isAdminConfigured(): boolean {
  return loadServiceAccount() !== null;
}

export function getAdminApp(): App | null {
  if (adminApp) return adminApp;
  const existing = getApps().find((a) => a.name === 'wegovroom-admin');
  if (existing) {
    adminApp = existing;
    return adminApp;
  }
  const sa = loadServiceAccount();
  if (!sa) return null;
  adminApp = initializeApp(
    {
      credential: cert(sa),
      projectId: sa.projectId || process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
    },
    'wegovroom-admin'
  );
  getFirestore(adminApp).settings({ ignoreUndefinedProperties: true });
  return adminApp;
}

export function getAdminDb(): Firestore | null {
  const a = getAdminApp();
  return a ? getFirestore(a) : null;
}

export function getAdminAuth(): Auth | null {
  const a = getAdminApp();
  return a ? getAuth(a) : null;
}

/**
 * Shared Firestore REST helper for server routes when Admin SDK credentials are not yet set.
 * Runs against the exact same Firebase project (`volopayassignment`) using the caller's
 * authenticated Firebase ID token so Firestore Security Rules are fully enforced.
 */
export function getFirestoreRestBase(): string {
  const projectId = process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID || 'volopayassignment';
  return `https://firestore.googleapis.com/v1/projects/${projectId}/databases/(default)/documents`;
}

export function jsToFirestoreValue(val: unknown): Record<string, unknown> {
  if (val === null || val === undefined) return { nullValue: null };
  if (typeof val === 'boolean') return { booleanValue: val };
  if (typeof val === 'number') {
    return Number.isInteger(val) ? { integerValue: String(val) } : { doubleValue: val };
  }
  if (typeof val === 'string') return { stringValue: val };
  if (Array.isArray(val)) {
    return { arrayValue: { values: val.map(jsToFirestoreValue) } };
  }
  if (typeof val === 'object') {
    const fields: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(val as Record<string, unknown>)) {
      if (v !== undefined) fields[k] = jsToFirestoreValue(v);
    }
    return { mapValue: { fields } };
  }
  return { stringValue: String(val) };
}

export function firestoreValueToJs(val: Record<string, unknown> | undefined): unknown {
  if (!val) return null;
  if ('nullValue' in val) return null;
  if ('booleanValue' in val) return Boolean(val.booleanValue);
  if ('integerValue' in val) return Number(val.integerValue);
  if ('doubleValue' in val) return Number(val.doubleValue);
  if ('stringValue' in val) return String(val.stringValue);
  if ('timestampValue' in val) return String(val.timestampValue);
  if ('arrayValue' in val) {
    const arr = (val.arrayValue as { values?: Record<string, unknown>[] })?.values || [];
    return arr.map(firestoreValueToJs);
  }
  if ('mapValue' in val) {
    const fields = (val.mapValue as { fields?: Record<string, Record<string, unknown>> })?.fields || {};
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(fields)) {
      out[k] = firestoreValueToJs(v);
    }
    return out;
  }
  return null;
}

export function firestoreDocToJs<T = Record<string, unknown>>(doc: {
  name?: string;
  fields?: Record<string, Record<string, unknown>>;
}): T {
  const out: Record<string, unknown> = {};
  if (doc.fields) {
    for (const [k, v] of Object.entries(doc.fields)) {
      out[k] = firestoreValueToJs(v);
    }
  }
  return out as T;
}

export function jsToFirestoreFields(obj: Record<string, unknown>): Record<string, unknown> {
  const fields: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(obj)) {
    if (v !== undefined) fields[k] = jsToFirestoreValue(v);
  }
  return fields;
}
