import { User } from 'firebase/auth';
import {
  collection,
  doc,
  getDoc,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  Unsubscribe,
  updateDoc,
} from 'firebase/firestore';
import { DEFAULT_ADMOB_CONFIG } from '../config/admob';
import { firestore, handleFirestoreError, isAdminUser, OperationType } from '../firebase';
import { db } from '../storage/db';
import { AdMobSettings } from '../types';

export interface CloudUserRecord {
  uid: string;
  displayName: string;
  email: string;
  photoURL: string;
  role: 'user' | 'admin';
  notesCount: number;
  tasksCount: number;
  expensesCount: number;
  khataCount: number;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

const clampCount = (n: number): number => {
  if (!Number.isFinite(n) || n < 0) return 0;
  return Math.min(100000, Math.floor(n));
};

const sanitizeAdId = (val: string, fallback: string): string => {
  const trimmed = (val || '').trim().slice(0, 120);
  return trimmed.length >= 5 ? trimmed : fallback;
};

const inFlightProfileSync = new Map<string, Promise<void>>();

export async function syncUserProfileToFirestore(user: User): Promise<void> {
  if (typeof navigator !== 'undefined' && !navigator.onLine) return;

  const existingPromise = inFlightProfileSync.get(user.uid);
  if (existingPromise) {
    return existingPromise;
  }

  const runSync = async () => {
    const path = `users/${user.uid}`;
    const userRef = doc(firestore, 'users', user.uid);

    let existingSnap;
    try {
      existingSnap = await getDoc(userRef);
    } catch (error) {
      handleFirestoreError(error, OperationType.GET, path);
    }

    const email = ((user.email || '').trim() || 'user@dainik.app').slice(0, 180);
    const displayName = (
      (user.displayName || '').trim() ||
      email.split('@')[0] ||
      'DAINIK User'
    ).slice(0, 120);
    const photoURL =
      user.photoURL && user.photoURL.startsWith('https://')
        ? user.photoURL.slice(0, 500)
        : '';

    const counts = {
      notesCount: clampCount(db.getNotes().length),
      tasksCount: clampCount(db.getTasks().length),
      expensesCount: clampCount(db.getExpenses().length),
      khataCount: clampCount(db.getKhataAccounts().length),
    };

    if (!existingSnap.exists()) {
      const role: 'user' | 'admin' = isAdminUser(user) ? 'admin' : 'user';
      try {
        await setDoc(userRef, {
          uid: user.uid,
          displayName,
          email,
          photoURL,
          role,
          ...counts,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      } catch (error) {
        handleFirestoreError(error, OperationType.CREATE, path);
      }
    } else {
      const existingData = existingSnap.data();
      const role: 'user' | 'admin' = isAdminUser(user)
        ? 'admin'
        : existingData?.role === 'admin'
          ? 'admin'
          : 'user';

      try {
        await updateDoc(userRef, {
          displayName,
          email,
          photoURL,
          role,
          ...counts,
          updatedAt: serverTimestamp(),
        });
      } catch (error) {
        handleFirestoreError(error, OperationType.UPDATE, path);
      }
    }
  };

  const promise = runSync().finally(() => {
    inFlightProfileSync.delete(user.uid);
  });
  inFlightProfileSync.set(user.uid, promise);
  return promise;
}

export async function fetchAdMobConfigFromFirestore(): Promise<AdMobSettings | null> {
  if (typeof navigator !== 'undefined' && !navigator.onLine) return null;

  const path = 'appConfig/admob';
  try {
    const snap = await getDoc(doc(firestore, 'appConfig', 'admob'));
    if (!snap.exists()) return null;
    const data = snap.data();
    return {
      enabled: Boolean(data.enabled),
      testMode: Boolean(data.testMode),
      showWebPreview: Boolean(data.showWebPreview),
      appId: sanitizeAdId(data.appId, DEFAULT_ADMOB_CONFIG.appId),
      homeBannerId: sanitizeAdId(data.homeBannerId, DEFAULT_ADMOB_CONFIG.homeBannerId),
      toolsBannerId: sanitizeAdId(data.toolsBannerId, DEFAULT_ADMOB_CONFIG.toolsBannerId),
      interstitialId: sanitizeAdId(data.interstitialId, DEFAULT_ADMOB_CONFIG.interstitialId),
      rewardedId: sanitizeAdId(data.rewardedId, DEFAULT_ADMOB_CONFIG.rewardedId),
      placements: {
        homeBottomBanner: Boolean(data.placements?.homeBottomBanner ?? true),
        toolsBanner: Boolean(data.placements?.toolsBanner ?? true),
        optionalRewarded: Boolean(data.placements?.optionalRewarded ?? true),
      },
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function saveAdMobConfigToFirestore(
  adMob: AdMobSettings,
  adminUid: string
): Promise<void> {
  const path = 'appConfig/admob';
  const payload = {
    enabled: Boolean(adMob.enabled),
    testMode: Boolean(adMob.testMode),
    showWebPreview: Boolean(adMob.showWebPreview),
    appId: sanitizeAdId(adMob.appId, DEFAULT_ADMOB_CONFIG.appId),
    homeBannerId: sanitizeAdId(adMob.homeBannerId, DEFAULT_ADMOB_CONFIG.homeBannerId),
    toolsBannerId: sanitizeAdId(adMob.toolsBannerId, DEFAULT_ADMOB_CONFIG.toolsBannerId),
    interstitialId: sanitizeAdId(adMob.interstitialId, DEFAULT_ADMOB_CONFIG.interstitialId),
    rewardedId: sanitizeAdId(adMob.rewardedId, DEFAULT_ADMOB_CONFIG.rewardedId),
    placements: {
      homeBottomBanner: Boolean(adMob.placements?.homeBottomBanner),
      toolsBanner: Boolean(adMob.placements?.toolsBanner),
      optionalRewarded: Boolean(adMob.placements?.optionalRewarded),
    },
    updatedBy: adminUid,
    updatedAt: serverTimestamp(),
  };

  try {
    await setDoc(doc(firestore, 'appConfig', 'admob'), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export function subscribeAllUsersForAdmin(
  onUpdate: (users: CloudUserRecord[]) => void,
  onError: (err: unknown) => void
): Unsubscribe {
  const q = query(collection(firestore, 'users'), orderBy('updatedAt', 'desc'));
  return onSnapshot(
    q,
    (snapshot) => {
      const records: CloudUserRecord[] = snapshot.docs.map((d) => {
        const data = d.data();
        return {
          uid: String(data.uid || d.id),
          displayName: String(data.displayName || 'User'),
          email: String(data.email || ''),
          photoURL: String(data.photoURL || ''),
          role: data.role === 'admin' ? 'admin' : 'user',
          notesCount: Number(data.notesCount || 0),
          tasksCount: Number(data.tasksCount || 0),
          expensesCount: Number(data.expensesCount || 0),
          khataCount: Number(data.khataCount || 0),
          createdAt: data.createdAt ?? null,
          updatedAt: data.updatedAt ?? null,
        };
      });
      onUpdate(records);
    },
    (error) => {
      onError(error);
      handleFirestoreError(error, OperationType.LIST, 'users');
    }
  );
}
