'use client';

import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import {
  User,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signInWithPopup,
  signOut,
  sendPasswordResetEmail,
  sendEmailVerification,
  updateProfile,
} from 'firebase/auth';
import { auth, googleProvider } from '@/lib/firebase/config';
import { getUserProfile, upsertUserProfile } from '@/lib/services/firestore-client';
import { AccountType, UserProfile } from '@/types';

interface AuthContextValue {
  user: User | null;
  profile: UserProfile | null;
  loading: boolean;
  loginWithEmail: (email: string, password: string) => Promise<void>;
  registerWithEmail: (input: {
    fullName: string;
    email: string;
    password: string;
    phoneNumber?: string;
    accountType?: AccountType;
  }) => Promise<void>;
  loginWithGoogle: () => Promise<void>;
  logout: () => Promise<void>;
  resetPassword: (email: string) => Promise<void>;
  resendVerificationEmail: () => Promise<void>;
  refreshProfile: () => Promise<void>;
  getIdToken: () => Promise<string | null>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

function buildFallbackProfile(
  firebaseUser: User,
  overrides?: {
    fullName?: string;
    phoneNumber?: string;
    accountType?: AccountType;
  }
): UserProfile {
  const now = new Date().toISOString();
  return {
    uid: firebaseUser.uid,
    fullName:
      overrides?.fullName ||
      firebaseUser.displayName ||
      firebaseUser.email?.split('@')[0] ||
      'Traveller',
    email: firebaseUser.email || '',
    phoneNumber: overrides?.phoneNumber || firebaseUser.phoneNumber || '',
    profileImage: firebaseUser.photoURL || '',
    accountType: overrides?.accountType || 'BOTH',
    createdAt: now,
    updatedAt: now,
  };
}

function formatAuthError(err: unknown): Error {
  const code = (err as { code?: string })?.code || '';
  switch (code) {
    case 'auth/invalid-credential':
    case 'auth/wrong-password':
    case 'auth/user-not-found':
      return new Error('Incorrect email or password. Please try again.');
    case 'auth/invalid-email':
      return new Error('Please enter a valid email address.');
    case 'auth/email-already-in-use':
      return new Error('An account with this email already exists. Try signing in instead.');
    case 'auth/weak-password':
      return new Error('Password is too weak. Please use at least 6 characters.');
    case 'auth/user-disabled':
      return new Error('This account has been disabled. Please contact support.');
    case 'auth/too-many-requests':
      return new Error('Too many attempts. Please wait a moment and try again.');
    case 'auth/network-request-failed':
      return new Error('Network error. Check your internet connection and try again.');
    case 'auth/operation-not-allowed':
      return new Error('This sign-in method is not enabled in Firebase Authentication.');
    case 'auth/unauthorized-domain': {
      const host = typeof window !== 'undefined' ? window.location.hostname : 'this domain';
      return new Error(
        `Google Sign-In is blocked on "${host}". Add "${host}" in Firebase Console → Authentication → Settings → Authorized domains (or sign in with Email & Password).`
      );
    }
    case 'auth/popup-blocked':
      return new Error('Sign-in popup was blocked by your browser. Please allow popups and try again.');
    case 'auth/popup-closed-by-user':
    case 'auth/cancelled-popup-request':
      return new Error('Google sign-in popup was closed before finishing.');
    default:
      if (err instanceof Error) {
        return new Error(err.message.replace(/^Firebase:\s*/i, ''));
      }
      return new Error('Authentication failed. Please try again.');
  }
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);

  // Prevents onAuthStateChanged from overwriting or racing with registerWithEmail's profile creation
  const pendingRegistrationUidRef = useRef<string | null>(null);
  const syncingUidRef = useRef<string | null>(null);

  const syncProfileInBackground = useCallback(
    async (
      firebaseUser: User,
      overrides?: {
        fullName?: string;
        phoneNumber?: string;
        accountType?: AccountType;
      }
    ) => {
      // Avoid duplicate concurrent syncs for the same user (unless explicit registration overrides are passed)
      if (!overrides && syncingUidRef.current === firebaseUser.uid) {
        return;
      }
      syncingUidRef.current = firebaseUser.uid;
      try {
        if (overrides) {
          const newProfile = buildFallbackProfile(firebaseUser, overrides);
          setProfile(newProfile);
          await upsertUserProfile(newProfile);
          return;
        }

        const existing = await getUserProfile(firebaseUser.uid);
        if (existing) {
          setProfile(existing);
          return;
        }

        const newProfile = buildFallbackProfile(firebaseUser);
        await upsertUserProfile(newProfile);
        setProfile(newProfile);
      } catch {
        // Keep the optimistic in-memory profile if Firestore is temporarily unreachable or rules aren't deployed
        setProfile((prev) =>
          prev && prev.uid === firebaseUser.uid ? prev : buildFallbackProfile(firebaseUser, overrides)
        );
      } finally {
        if (syncingUidRef.current === firebaseUser.uid) {
          syncingUidRef.current = null;
        }
      }
    },
    []
  );

  useEffect(() => {
    // Firebase Google OAuth allows `localhost` by default, not LAN/VirtualBox IPs like 192.168.56.1.
    // Redirect automatically to localhost when running locally so Google Sign-In works out of the box.
    if (
      typeof window !== 'undefined' &&
      /^192\.168\.\d+\.\d+$/.test(window.location.hostname) &&
      window.location.port
    ) {
      const target = `${window.location.protocol}//localhost:${window.location.port}${window.location.pathname}${window.location.search}${window.location.hash}`;
      window.location.replace(target);
      return;
    }

    const unsubscribe = onAuthStateChanged(auth, (firebaseUser) => {
      setUser(firebaseUser);

      if (firebaseUser) {
        // Give the UI an instant profile & unblock rendering immediately instead of waiting on Firestore
        setProfile((prev) =>
          prev && prev.uid === firebaseUser.uid ? prev : buildFallbackProfile(firebaseUser)
        );
        setLoading(false);

        if (pendingRegistrationUidRef.current !== firebaseUser.uid) {
          void syncProfileInBackground(firebaseUser);
        }
      } else {
        setProfile(null);
        setLoading(false);
      }
    });

    return () => unsubscribe();
  }, [syncProfileInBackground]);

  const loginWithEmail = async (email: string, password: string) => {
    try {
      const cred = await signInWithEmailAndPassword(auth, email.trim(), password);
      setUser(cred.user);
      setProfile((prev) =>
        prev && prev.uid === cred.user.uid ? prev : buildFallbackProfile(cred.user)
      );
      setLoading(false);
      void syncProfileInBackground(cred.user);
    } catch (err) {
      throw formatAuthError(err);
    }
  };

  const registerWithEmail = async (input: {
    fullName: string;
    email: string;
    password: string;
    phoneNumber?: string;
    accountType?: AccountType;
  }) => {
    const cleanName = input.fullName.trim();
    const cleanPhone = input.phoneNumber?.trim() || '';
    const chosenType = input.accountType || 'BOTH';

    try {
      const cred = await createUserWithEmailAndPassword(auth, input.email.trim(), input.password);
      pendingRegistrationUidRef.current = cred.user.uid;

      const immediateProfile = buildFallbackProfile(cred.user, {
        fullName: cleanName,
        phoneNumber: cleanPhone,
        accountType: chosenType,
      });

      setUser(cred.user);
      setProfile(immediateProfile);
      setLoading(false);

      // Run profile update, verification email, and Firestore persistence in parallel in the background
      void Promise.allSettled([
        updateProfile(cred.user, { displayName: cleanName }),
        sendEmailVerification(cred.user),
        syncProfileInBackground(cred.user, {
          fullName: cleanName,
          phoneNumber: cleanPhone,
          accountType: chosenType,
        }),
      ]).finally(() => {
        if (pendingRegistrationUidRef.current === cred.user.uid) {
          pendingRegistrationUidRef.current = null;
        }
      });
    } catch (err) {
      pendingRegistrationUidRef.current = null;
      throw formatAuthError(err);
    }
  };

  const loginWithGoogle = async () => {
    try {
      const cred = await signInWithPopup(auth, googleProvider);
      setUser(cred.user);
      setProfile((prev) =>
        prev && prev.uid === cred.user.uid ? prev : buildFallbackProfile(cred.user)
      );
      setLoading(false);
      void syncProfileInBackground(cred.user);
    } catch (err) {
      throw formatAuthError(err);
    }
  };

  const logout = async () => {
    await signOut(auth);
    setUser(null);
    setProfile(null);
  };

  const resetPassword = async (email: string) => {
    try {
      await sendPasswordResetEmail(auth, email.trim());
    } catch (err) {
      throw formatAuthError(err);
    }
  };

  const resendVerificationEmail = async () => {
    if (auth.currentUser) {
      await sendEmailVerification(auth.currentUser);
    }
  };

  const refreshProfile = async () => {
    if (auth.currentUser) {
      const p = await getUserProfile(auth.currentUser.uid);
      if (p) setProfile(p);
    }
  };

  const getIdToken = async (): Promise<string | null> => {
    if (!auth.currentUser) return null;
    return auth.currentUser.getIdToken();
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        profile,
        loading,
        loginWithEmail,
        registerWithEmail,
        loginWithGoogle,
        logout,
        resetPassword,
        resendVerificationEmail,
        refreshProfile,
        getIdToken,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
