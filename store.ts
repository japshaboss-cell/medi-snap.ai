
import { collection, doc, setDoc, getDoc, getDocs, deleteDoc, updateDoc, query, where } from 'firebase/firestore';
import { db } from './firebase';
import { User, ProductInfo, SavedRecord, Comment, AdminSettings } from './types';

const isMock = !db.app.options.projectId || db.app.options.projectId === 'medisnap-mock';

// New storage keys pattern: medisnap_{category}_{userId}
const getLocalKey = (category: string, userId: string = 'guest') => `medisnap_${category}_${userId}`;

const getLocal = (key: string) => {
  try {
    const d = localStorage.getItem(key);
    return d ? JSON.parse(d) : null;
  } catch (e) {
    return null;
  }
};

const setLocal = (key: string, data: any) => {
  try {
    localStorage.setItem(key, JSON.stringify(data));
  } catch (e) {
    console.warn("LocalStorage full, clearing old data...");
    // If quota exceeded, we don't crash, we just fail to save this specific item
  }
};

const sanitizeForStorage = (product: ProductInfo) => {
  const { imageUrl, ...rest } = product;
  return rest;
};

// --- AUTH ---
export const getUserProfile = async (uid: string): Promise<User | null> => {
  const localProfile = getLocal(getLocalKey('profile', uid));
  if (isMock) return localProfile;

  try {
    const d = await getDoc(doc(db, 'users', uid));
    if (d.exists()) {
      const p = d.data() as User;
      if (p.email === 'nazrulpanna28@gmail.com') p.isAdmin = true;
      setLocal(getLocalKey('profile', uid), p);
      return p;
    }
  } catch (e) {
    console.warn("Firestore profile fetch failed, using local fallback.");
  }
  return localProfile;
};

export const createUserProfile = async (user: User, provider: string) => {
  const profile = { ...user, provider, createdAt: Date.now(), isLoggedIn: true };
  setLocal(getLocalKey('profile', user.id), profile);

  if (!isMock) {
    try {
      await setDoc(doc(db, 'users', user.id), profile);
    } catch (e) {
      console.warn("Cloud profile sync failed.");
    }
  }
};

export const updateUserLoginState = async (uid: string, isLoggedIn: boolean) => {
  const profile = getLocal(getLocalKey('profile', uid));
  if (profile) {
    profile.isLoggedIn = isLoggedIn;
    setLocal(getLocalKey('profile', uid), profile);
  }
  if (!isMock) {
    try { await updateDoc(doc(db, 'users', uid), { isLoggedIn }); } catch(e) {}
  }
};

// --- HISTORY ---
export const getHistory = async (userId: string = 'guest'): Promise<ProductInfo[]> => {
  const localItems = (getLocal(getLocalKey('history', userId)) || []).sort((a: any, b: any) => b.timestamp - a.timestamp);
  
  if (isMock || userId === 'guest') return localItems;

  try {
    const snap = await getDocs(collection(db, 'users', userId, 'history'));
    const cloudItems = snap.docs.map(d => d.data() as ProductInfo);
    const merged = [...cloudItems];
    localItems.forEach((li: any) => {
      if (!merged.find(ci => ci.id === li.id)) merged.push(li);
    });
    return merged.sort((a, b) => b.timestamp - a.timestamp).slice(0, 50);
  } catch (e) {
    return localItems;
  }
};

export const addToHistory = async (product: ProductInfo, userId: string = 'guest') => {
  const safeProduct = sanitizeForStorage(product);
  const current = getLocal(getLocalKey('history', userId)) || [];
  const updated = [safeProduct, ...current.filter((p: any) => p.id !== safeProduct.id)].slice(0, 50);
  setLocal(getLocalKey('history', userId), updated);

  if (!isMock && userId !== 'guest') {
    try {
      await setDoc(doc(db, 'users', userId, 'history', safeProduct.id), safeProduct);
    } catch (e) {
      console.warn("History cloud sync failed.");
    }
  }
};

// --- SAVED ---
export const getSavedProducts = async (userId: string): Promise<ProductInfo[]> => {
  const localRecords = (getLocal(getLocalKey('saved', userId)) || []) as SavedRecord[];
  const localItems = localRecords.sort((a, b) => b.savedAt - a.savedAt).map(r => r.product);

  if (isMock) return localItems;

  try {
    const snap = await getDocs(collection(db, 'users', userId, 'savedItems'));
    const cloudRecords = snap.docs.map(d => d.data() as SavedRecord);
    const cloudItems = cloudRecords.sort((a, b) => b.savedAt - a.savedAt).map(r => r.product);
    const merged = [...cloudItems];
    localItems.forEach(li => {
      if (!merged.find(ci => ci.id === li.id)) merged.push(li);
    });
    return merged;
  } catch (e) {
    return localItems;
  }
};

export const saveProduct = async (userId: string, product: ProductInfo) => {
  const safeProduct = sanitizeForStorage(product);
  const record: SavedRecord = { userId, productId: safeProduct.id, product: safeProduct as ProductInfo, savedAt: Date.now() };
  
  const current = getLocal(getLocalKey('saved', userId)) || [];
  const updated = [record, ...current.filter((r: any) => r.productId !== safeProduct.id)];
  setLocal(getLocalKey('saved', userId), updated);

  if (!isMock) {
    try {
      await setDoc(doc(db, 'users', userId, 'savedItems', safeProduct.id), record);
    } catch (e) {
      console.warn("Save cloud sync failed.");
    }
  }
};

export const removeSavedProduct = async (userId: string, productId: string) => {
  const current = getLocal(getLocalKey('saved', userId)) || [];
  const updated = current.filter((r: any) => r.productId !== productId);
  setLocal(getLocalKey('saved', userId), updated);

  if (!isMock) {
    try { await deleteDoc(doc(db, 'users', userId, 'savedItems', productId)); } catch (e) {}
  }
};

// --- MIGRATION ---
export const migrateGuestData = async (userId: string) => {
  const guestHistory = getLocal(getLocalKey('history', 'guest')) || [];
  if (guestHistory.length === 0) return;

  const userHistory = getLocal(getLocalKey('history', userId)) || [];
  const merged = [...userHistory];
  
  for (const item of guestHistory) {
    if (!merged.find(m => m.id === item.id)) {
      merged.push(item);
      if (!isMock) {
        try { await setDoc(doc(db, 'users', userId, 'history', item.id), item); } catch(e) {}
      }
    }
  }
  
  setLocal(getLocalKey('history', userId), merged.slice(0, 50));
  localStorage.removeItem(getLocalKey('history', 'guest'));
};

// --- COMMENTS & SETTINGS ---
export const getComments = async (productId?: string): Promise<Comment[]> => {
  try {
    const ref = collection(db, 'comments');
    const q = productId ? query(ref, where('productId', '==', productId)) : ref;
    const snap = await getDocs(q);
    return snap.docs.map(d => d.data() as Comment).sort((a,b) => b.timestamp - a.timestamp);
  } catch (e) {
    return [];
  }
};

export const addComment = async (comment: Comment) => {
  if (!isMock) { try { await setDoc(doc(db, 'comments', comment.id), comment); } catch (e) {} }
};

// Fix: Added missing export deleteComment
export const deleteComment = async (id: string) => {
  if (!isMock) { try { await deleteDoc(doc(db, 'comments', id)); } catch (e) {} }
};

// Fix: Added missing export updateComment
export const updateComment = async (comment: Comment) => {
  if (!isMock) { try { await updateDoc(doc(db, 'comments', comment.id), { ...comment }); } catch (e) {} }
};

export const getAdminSettings = async (): Promise<AdminSettings> => {
  const def: AdminSettings = { adEnabled: true, directAdEnabled: true };
  try {
    const d = await getDoc(doc(db, 'settings', 'admin'));
    return d.exists() ? { ...def, ...d.data() } as AdminSettings : def;
  } catch (e) {
    return def;
  }
};

export const setAdminSettings = async (settings: AdminSettings) => {
  if (!isMock) { try { await setDoc(doc(db, 'settings', 'admin'), settings); } catch (e) { throw e; } }
};
