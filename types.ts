
export enum AppLanguage {
  EN = 'English',
  ES = 'Spanish',
  FR = 'French',
  DE = 'German',
  ZH = 'Chinese',
  HI = 'Hindi',
  AR = 'Arabic',
  BN = 'Bengali'
}

export interface User {
  id: string;
  email: string;
  name: string;
  isAdmin: boolean;
  isLoggedIn?: boolean;
}

export interface AuthRecord extends User {
  passwordHash?: string; // Optional for Google OAuth users
  authProvider: 'email' | 'google';
}

export interface Alternative {
  name: string;
  reason: string;
}

export interface ProductInfo {
  id: string;
  timestamp: number;
  isValidProduct: boolean;
  name: string;
  brand: string;
  company: string;
  country: string;
  ingredients: string[];
  uses: string[];
  benefits: string[];
  risks: string[];
  warnings: string[];
  ageRestrictions: string;
  storageInstructions: string;
  referencesSummary: string;
  alternatives: Alternative[];
  imageUrl?: string; // Local base64 cache
  groundingLinks?: Array<{ title: string; uri: string }>;
}

export interface SavedRecord {
  userId: string;
  productId: string;
  product: ProductInfo;
  savedAt: number;
}

export interface Comment {
  id: string;
  productId: string;
  userId: string;
  userName: string;
  text: string;
  rating: number; // 1-5
  timestamp: number;
  isPinned: boolean;
}

export interface AdminSettings {
  adEnabled: boolean;
  directAdEnabled: boolean;
  adCode?: string;
  directAdLink?: string;
}
