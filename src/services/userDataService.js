import { addDoc, collection, doc, getDoc, serverTimestamp, setDoc } from 'firebase/firestore';
import { db } from '../config/firebase';

const emptyWorkspace = {
  saved: [],
  compare: [],
  alertsEnabled: false,
  preferences: { priceAlerts: true, desktopNotifications: false, deliveryEstimates: true, country: 'Colombia', city: 'Bogotá', license: 'Explorador' },
};

export async function ensureUserProfile(user) {
  if (!db || !user) return;
  await setDoc(doc(db, 'users', user.uid), {
    email: user.email ?? '',
    displayName: user.displayName ?? '',
    photoURL: user.photoURL ?? '',
    provider: user.providerData?.[0]?.providerId ?? 'password',
    schemaVersion: 1,
    updatedAt: serverTimestamp(),
  }, { merge: true });
}

export async function loadWorkspace(userId) {
  if (!db || !userId) return emptyWorkspace;
  const snapshot = await getDoc(doc(db, 'users', userId, 'private', 'workspace'));
  return snapshot.exists() ? { ...emptyWorkspace, ...snapshot.data() } : emptyWorkspace;
}

export async function saveWorkspace(userId, workspace) {
  if (!db || !userId) return;
  await setDoc(doc(db, 'users', userId, 'private', 'workspace'), {
    ...workspace,
    updatedAt: serverTimestamp(),
  }, { merge: true });
}

// El historial va en una subcolección: crece sin inflar el documento principal.
// Nunca almacenamos contraseñas, tokens ni información de pago del usuario.
export async function logUserActivity(userId, type, detail = {}) {
  if (!db || !userId) return;
  await addDoc(collection(db, 'users', userId, 'private', 'workspace', 'events'), {
    type,
    detail,
    createdAt: serverTimestamp(),
  });
}

