
export interface Profile {
  id: string;
  name: string;
  age: number;
  location: string;
  bio: string;
  interests: string[];
  gender: 'male' | 'female' | 'other';
  jobTitle?: string;
  imageUrl?: string; // Optional custom image URL/Base64
}

export interface UserProfile extends Profile {
  phoneNumber?: string;
  preferences: {
    ageRange: [number, number];
    genderPreference: 'male' | 'female' | 'both';
  };
}

export interface Match extends Profile {
  matchedAt: Date;
  lastMessage?: string;
}

export enum AppView {
  ONBOARDING = 'ONBOARDING',
  DISCOVER = 'DISCOVER',
  MATCHES = 'MATCHES',
  CHAT = 'CHAT',
  PROFILE = 'PROFILE',
  EDIT_PROFILE = 'EDIT_PROFILE',
  SETTINGS = 'SETTINGS',
  SUBSCRIPTION = 'SUBSCRIPTION'
}

export interface ChatMessage {
  id: string;
  senderId: string;
  text: string;
  timestamp: Date;
  isMe: boolean;
}

export enum SubscriptionTier {
  TRIAL = 'TRIAL',
  BASIC = 'BASIC',
  PREMIUM = 'PREMIUM',
  VIP = 'VIP',
  EXPIRED = 'EXPIRED'
}

export interface UserSubscription {
  tier: SubscriptionTier;
  startDate: string; // ISO String
  expiryDate: string; // ISO String
}
