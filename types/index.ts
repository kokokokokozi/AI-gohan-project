// 冷蔵庫の食材データ型
export interface FridgeItem {
  id: string;
  name: string;
  category: string;
  amount?: string;
  unit?: string;
  count?: string;
  expiry?: string;
  image?: string;
  location: '冷蔵' | '冷凍' | 'その他';
  createdAt: Date;
  updatedAt: Date;
  userId?: string;
}

// 買い物リストのアイテム型
export interface BuyListItem {
  id: string;
  name: string;
  checked: boolean;
  category?: string;
  priority?: 'high' | 'medium' | 'low';
  amount?: string;
  memo?: string;
  createdAt: Date;
  updatedAt: Date;
  userId?: string;
}

// カテゴリの型定義
export type Category = '野菜' | '肉類' | '魚介類' | '卵・乳製品' | '主食' | '調味料' | 'その他';

// 優先度の型定義
export type Priority = 'high' | 'medium' | 'low';

// 保存場所の型定義
export type Location = '冷蔵' | '冷凍' | 'その他';

// ユーザー情報の型定義
export interface User {
  id: string;
  name: string;
  email: string;
  avatar?: string;
  role: 'owner' | 'member';
  createdAt: Date;
}

// 家族グループの型定義
export interface FamilyGroup {
  id: string;
  name: string;
  ownerId: string;
  members: FamilyMember[];
  settings: FamilySettings;
  createdAt: Date;
  updatedAt: Date;
}

// 家族メンバーの型定義
export interface FamilyMember {
  userId: string;
  role: 'owner' | 'member';
  permissions: Permission[];
  joinedAt: Date;
}

// 権限の型定義
export type Permission = 'read' | 'write' | 'delete' | 'manage_members';

// 家族設定の型定義
export interface FamilySettings {
  allowGuestAccess: boolean;
  requireApprovalForNewItems: boolean;
  enableNotifications: boolean;
  notificationSettings: NotificationSettings;
}

// 通知設定の型定義
export interface NotificationSettings {
  itemAdded: boolean;
  itemCompleted: boolean;
  itemDeleted: boolean;
  memberJoined: boolean;
  memberLeft: boolean;
}

// 購買履歴の型定義
export interface PurchaseHistory {
  id: string;
  items: PurchaseItem[];
  totalAmount: number;
  storeName?: string;
  purchaseDate: Date;
  userId: string;
  familyGroupId?: string;
  notes?: string;
}

// 購買アイテムの型定義
export interface PurchaseItem {
  name: string;
  category: string;
  amount: string;
  price?: number;
  quantity: number;
}

// 分析データの型定義
export interface AnalyticsData {
  frequentItems: FrequentItem[];
  seasonalPatterns: SeasonalPattern[];
  budgetTracking: BudgetData;
  wasteReduction: WasteData;
  shoppingFrequency: FrequencyData;
}

// よく買う商品の型定義
export interface FrequentItem {
  name: string;
  category: string;
  frequency: number;
  lastPurchased: Date;
  averageInterval: number; // 日数
}

// 季節パターンの型定義
export interface SeasonalPattern {
  season: string;
  items: string[];
  months: number[];
}

// 予算データの型定義
export interface BudgetData {
  weekly: number;
  monthly: number;
  spent: number;
  remaining: number;
  trends: BudgetTrend[];
}

// 予算トレンドの型定義
export interface BudgetTrend {
  period: string;
  amount: number;
  date: Date;
}

// 廃棄削減データの型定義
export interface WasteData {
  savedItems: number;
  savedAmount: number;
  wastePercentage: number;
  improvement: number; // 改善率
}

// 購買頻度データの型定義
export interface FrequencyData {
  averageDaysBetween: number;
  mostActiveDay: string;
  mostActiveTime: string;
  shoppingPatterns: ShoppingPattern[];
}

// 購買パターンの型定義
export interface ShoppingPattern {
  day: string;
  frequency: number;
  averageAmount: number;
}