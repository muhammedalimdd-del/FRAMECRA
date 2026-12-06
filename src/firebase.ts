import { initializeApp } from 'firebase/app';
import {
  getAuth,
  getRedirectResult,
  GoogleAuthProvider,
  signInWithPopup,
  signInWithRedirect,
  signOut,
  type User,
} from 'firebase/auth';
import { doc, getDocFromServer, getFirestore } from 'firebase/firestore';
import firebaseConfig from '../firebase-applet-config.json';

const viteEnv = (import.meta as { env?: Record<string, string | undefined> }).env ?? {};
const hasCustomFirebaseEnv = Boolean(
  viteEnv.VITE_FIREBASE_API_KEY && viteEnv.VITE_FIREBASE_PROJECT_ID
);

const resolvedFirebaseConfig = hasCustomFirebaseEnv
  ? {
      apiKey: viteEnv.VITE_FIREBASE_API_KEY!,
      authDomain:
        viteEnv.VITE_FIREBASE_AUTH_DOMAIN ||
        `${viteEnv.VITE_FIREBASE_PROJECT_ID}.firebaseapp.com`,
      projectId: viteEnv.VITE_FIREBASE_PROJECT_ID!,
      storageBucket:
        viteEnv.VITE_FIREBASE_STORAGE_BUCKET ||
        `${viteEnv.VITE_FIREBASE_PROJECT_ID}.firebasestorage.app`,
      messagingSenderId: viteEnv.VITE_FIREBASE_MESSAGING_SENDER_ID || '',
      appId: viteEnv.VITE_FIREBASE_APP_ID || '',
    }
  : firebaseConfig;

const FIRESTORE_DATABASE_ID = hasCustomFirebaseEnv
  ? viteEnv.VITE_FIREBASE_DATABASE_ID || '(default)'
  : (firebaseConfig as { firestoreDatabaseId?: string }).firestoreDatabaseId ||
    'ai-studio-78d01849-0839-46bb-960e-ac864472028e';

const app = initializeApp(resolvedFirebaseConfig);
export const db = getFirestore(app, FIRESTORE_DATABASE_ID);
export const auth = getAuth(app);

// Standard Google Sign-In provider (no restricted Workspace scopes) so any Google account can sign in
export const basicGoogleProvider = new GoogleAuthProvider();
basicGoogleProvider.setCustomParameters({ prompt: 'select_account' });

export async function signInWithGoogle(): Promise<User> {
  const result = await signInWithPopup(auth, basicGoogleProvider);
  return result.user;
}

export async function signInWithGoogleRedirect(): Promise<void> {
  await signInWithRedirect(auth, basicGoogleProvider);
}

export async function completeGoogleRedirectSignIn(): Promise<User | null> {
  const result = await getRedirectResult(auth);
  return result?.user ?? null;
}

export type AuthErrorKind =
  | 'unauthorized-domain'
  | 'popup-blocked'
  | 'operation-not-allowed'
  | 'network'
  | 'cancelled'
  | 'generic';

export interface AuthErrorInfo {
  kind: AuthErrorKind;
  message: string;
  hostname?: string;
  firebaseSettingsUrl?: string;
}

export function getFirebaseAuthSettingsUrl(): string {
  return `https://console.firebase.google.com/project/${resolvedFirebaseConfig.projectId}/authentication/settings`;
}

export function parseFirebaseAuthError(
  error: unknown,
  fallbackMessage = 'Unable to sign in with Google. Please try again.'
): AuthErrorInfo {
  const code =
    typeof error === 'object' && error !== null && 'code' in error
      ? String((error as { code?: unknown }).code ?? '')
      : '';
  const rawMessage = error instanceof Error ? error.message : String(error ?? '');
  const combined = `${code} ${rawMessage}`.toLowerCase();

  if (
    combined.includes('popup-closed-by-user') ||
    combined.includes('cancelled-popup-request')
  ) {
    return {
      kind: 'cancelled',
      message: '',
    };
  }

  if (combined.includes('unauthorized-domain')) {
    const hostname =
      typeof window !== 'undefined' && window.location?.hostname
        ? window.location.hostname
        : '';
    return {
      kind: 'unauthorized-domain',
      message:
        'Google Sign-In is temporarily unavailable on this domain until the site owner authorizes it.',
      hostname,
      firebaseSettingsUrl: getFirebaseAuthSettingsUrl(),
    };
  }

  if (combined.includes('popup-blocked')) {
    return {
      kind: 'popup-blocked',
      message:
        'Your browser blocked the Google sign-in popup. Allow popups or continue with redirect sign-in below.',
    };
  }

  if (combined.includes('operation-not-allowed')) {
    return {
      kind: 'operation-not-allowed',
      message:
        'Google Sign-In is not enabled in Firebase Authentication for this project yet.',
      firebaseSettingsUrl: getFirebaseAuthSettingsUrl(),
    };
  }

  if (combined.includes('network-request-failed')) {
    return {
      kind: 'network',
      message:
        'Network connection failed while contacting Google Sign-In. Check your connection and try again.',
    };
  }

  return {
    kind: 'generic',
    message: rawMessage || fallbackMessage,
  };
}

export async function signOutUser(): Promise<void> {
  await signOut(auth);
}

export const FIREBASE_CONFIG_META = {
  projectId: resolvedFirebaseConfig.projectId,
  firestoreDatabaseId: FIRESTORE_DATABASE_ID,
};

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

async function testConnection(): Promise<void> {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Please check your Firebase configuration.');
    }
  }
}

void testConnection();
