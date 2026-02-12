import React, { createContext, useState, useContext, useEffect } from 'react';
import { User, AppLanguage, ProductInfo, AdminSettings } from './types';
import { getUserProfile, getAdminSettings, updateUserLoginState, createUserProfile, migrateGuestData } from './store';
import { auth } from './firebase';
import { onAuthStateChanged, signOut } from 'firebase/auth';

interface AppContextType {
  isInitializing: boolean;
  user: User | null;
  setUser: (user: User | null) => void;
  logout: () => void;
  
  isAuthModalOpen: boolean;
  openAuthModal: () => void;
  closeAuthModal: () => void;

  language: AppLanguage;
  setLanguage: (lang: AppLanguage) => void;
  currentProduct: ProductInfo | null;
  setCurrentProduct: (product: ProductInfo | null) => void;
  settings: AdminSettings;
  updateSettings: (s: AdminSettings) => void;
}

const AppContext = createContext<AppContextType | undefined>(undefined);

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [isInitializing, setIsInitializing] = useState(true);
  const [user, setUserState] = useState<User | null>(null);
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);
  const [language, setLanguage] = useState<AppLanguage>(AppLanguage.EN);
  const [currentProduct, setCurrentProduct] = useState<ProductInfo | null>(null);
  const [settings, setSettingsState] = useState<AdminSettings>({ adEnabled: true, directAdEnabled: true });

  useEffect(() => {
    const initializeApp = async () => {
      try {
        const adminSettings = await getAdminSettings();
        setSettingsState(adminSettings);
      } catch (e) {
        console.error("Failed to load settings during init", e);
      }

      const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
        try {
          if (firebaseUser) {
            let profile = await getUserProfile(firebaseUser.uid);
            
            if (!profile) {
              const cleanEmail = firebaseUser.email?.toLowerCase() || '';
              const isAdmin = cleanEmail === 'nazrulpanna28@gmail.com';
              profile = {
                id: firebaseUser.uid,
                email: cleanEmail,
                name: firebaseUser.displayName || cleanEmail.split('@')[0] || 'User',
                isAdmin,
                isLoggedIn: true
              };
              await createUserProfile(profile, firebaseUser.providerData[0]?.providerId || 'email').catch(() => {});
            }

            if (profile) {
              if (profile.email === 'nazrulpanna28@gmail.com') profile.isAdmin = true;
              setUserState(profile);
              await updateUserLoginState(firebaseUser.uid, true).catch(() => {});
              // Migrate data from guest to this user
              await migrateGuestData(firebaseUser.uid).catch(console.error);
            }
          } else {
            setUserState(null);
          }
        } catch (e) {
          console.error("Auth state change error:", e);
        } finally {
          setIsInitializing(false);
        }
      });

      return unsubscribe;
    };

    const cleanupPromise = initializeApp();
    return () => {
      cleanupPromise.then(unsubscribe => { if (unsubscribe) unsubscribe(); });
    };
  }, []);

  const setUser = (newUser: User | null) => {
    setUserState(newUser);
  };

  const logout = async () => {
    try {
      if (user) {
        await updateUserLoginState(user.id, false).catch(() => {});
      }
      await signOut(auth);
      setUserState(null);
    } catch (e) {
      console.error("Logout error", e);
    }
  };

  const openAuthModal = () => setIsAuthModalOpen(true);
  const closeAuthModal = () => setIsAuthModalOpen(false);

  const updateSettings = (newSettings: AdminSettings) => {
    setSettingsState(newSettings);
  };

  return (
    <AppContext.Provider value={{
      isInitializing,
      user, setUser, logout,
      isAuthModalOpen, openAuthModal, closeAuthModal,
      language, setLanguage, 
      currentProduct, setCurrentProduct,
      settings, updateSettings
    }}>
      {children}
    </AppContext.Provider>
  );
};

export const useAppContext = () => {
  const context = useContext(AppContext);
  if (!context) throw new Error("useAppContext must be used within AppProvider");
  return context;
};
