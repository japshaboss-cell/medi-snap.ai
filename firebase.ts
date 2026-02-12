import { initializeApp, getApps, getApp } from 'firebase/app';
import { getAuth, GoogleAuthProvider } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';

const firebaseConfig = {
  apiKey: "AIzaSyCDd8-iS2gJp0qQ-12dZarpUwz2D4-6NjA",
  authDomain: "studio-527878509-fb5cf.firebaseapp.com",
  projectId: "studio-527878509-fb5cf",
  storageBucket: "studio-527878509-fb5cf.firebasestorage.app",
  messagingSenderId: "216676539384",
  appId: "1:216676539384:web:4cce87b64208062511940d"
};

// Use existing instance to avoid duplicate initialization errors
export const app = !getApps().length ? initializeApp(firebaseConfig) : getApp();
export const auth = getAuth(app);
export const db = getFirestore(app);
export const googleProvider = new GoogleAuthProvider();
