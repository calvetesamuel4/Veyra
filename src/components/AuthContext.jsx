import { createContext, useContext, useEffect, useState } from 'react';
import { createUserWithEmailAndPassword, onAuthStateChanged, sendPasswordResetEmail, signInWithEmailAndPassword, signInWithPopup, signOut } from 'firebase/auth';
import { auth, googleProvider, isFirebaseConfigured } from '../config/firebase';
import { ensureUserProfile } from '../services/userDataService';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!auth) { setLoading(false); return undefined; }
    return onAuthStateChanged(auth, currentUser => { setUser(currentUser); if (currentUser) ensureUserProfile(currentUser); setLoading(false); });
  }, []);

  const signInWithGoogle = async () => {
    if (!auth) throw new Error('Firebase todavía no está configurado.');
    const result = await signInWithPopup(auth, googleProvider);
    await ensureUserProfile(result.user);
    return result;
  };
  const signInWithEmail = (email, password) => {
    if (!auth) throw new Error('Firebase todavía no está configurado.');
    return signInWithEmailAndPassword(auth, email, password);
  };
  const registerWithEmail = async (email, password) => {
    if (!auth) throw new Error('Firebase todavía no está configurado.');
    const result = await createUserWithEmailAndPassword(auth, email, password);
    await ensureUserProfile(result.user);
    return result;
  };
  const resetPassword = email => {
    if (!auth) throw new Error('Firebase todavía no está configurado.');
    return sendPasswordResetEmail(auth, email);
  };
  return <AuthContext.Provider value={{ user, loading, signInWithGoogle, signInWithEmail, registerWithEmail, resetPassword, logout: () => auth ? signOut(auth) : Promise.resolve(), isFirebaseConfigured }}>{children}</AuthContext.Provider>;
}

export function useAuth() { return useContext(AuthContext); }
