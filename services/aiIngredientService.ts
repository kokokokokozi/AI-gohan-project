import { FridgeItem } from '../types';

// AI食材認識の結果型
export interface IngredientRecognitionResult {
  name: string;
  category: string;
  confidence: number;
  estimatedExpiry?: Date;
  nutritionalInfo?: {
    calories?: number;
    protein?: number;
    carbs?: number;
    fat?: number;
  };
  suggestedStorage: '冷蔵' | '冷凍' | 'その他';
  tips?: string[];
}

// バーコード認識の結果型
export interface BarcodeRecognitionResult {
  name: string;
  category: string;
  brand?: string;
  estimatedExpiry?: Date;
  nutritionalInfo?: {
    calories?: number;
    protein?: number;
    carbs?: number;
    fat?: number;
  };
  suggestedStorage: '冷蔵' | '冷凍' | 'その他';
}

// 食材データベース（実際のアプリでは外部APIを使用）
const INGREDIENT_DATABASE = {
  // 野菜類
  'にんじん': {
    category: '野菜',
    expiryDays: 14,
    storage: '冷蔵' as const,
    nutritionalInfo: { calories: 41, protein: 0.9, carbs: 9.6, fat: 0.2 },
    tips: ['乾燥を防ぐため、湿ったキッチンペーパーで包んで保存']
  },
  'たまねぎ': {
    category: '野菜',
    expiryDays: 30,
    storage: 'その他' as const,
    nutritionalInfo: { calories: 37, protein: 1.1, carbs: 8.8, fat: 0.1 },
    tips: ['風通しの良い場所で常温保存']
  },
  'じゃがいも': {
    category: '野菜',
    expiryDays: 21,
    storage: 'その他' as const,
    nutritionalInfo: { calories: 77, protein: 2.0, carbs: 17.5, fat: 0.1 },
    tips: ['暗くて涼しい場所で保存', 'リンゴと一緒に保存すると発芽を抑制']
  },
  'キャベツ': {
    category: '野菜',
    expiryDays: 7,
    storage: '冷蔵' as const,
    nutritionalInfo: { calories: 23, protein: 1.3, carbs: 5.8, fat: 0.1 },
    tips: ['芯をくり抜いて湿ったキッチンペーパーを詰める']
  },
  'トマト': {
    category: '野菜',
    expiryDays: 5,
    storage: '冷蔵' as const,
    nutritionalInfo: { calories: 18, protein: 0.9, carbs: 3.9, fat: 0.2 },
    tips: ['ヘタを下にして保存', '完熟するまで常温保存']
  },
  
  // 肉類
  '鶏胸肉': {
    category: '肉類',
    expiryDays: 2,
    storage: '冷蔵' as const,
    nutritionalInfo: { calories: 165, protein: 31.0, carbs: 0, fat: 3.6 },
    tips: ['冷凍保存で1ヶ月保存可能', '調理前は必ず十分に加熱']
  },
  '豚ロース': {
    category: '肉類',
    expiryDays: 2,
    storage: '冷蔵' as const,
    nutritionalInfo: { calories: 263, protein: 19.9, carbs: 0, fat: 19.3 },
    tips: ['冷凍保存で1ヶ月保存可能']
  },
  '牛ひき肉': {
    category: '肉類',
    expiryDays: 1,
    storage: '冷蔵' as const,
    nutritionalInfo: { calories: 254, protein: 17.2, carbs: 0, fat: 20.0 },
    tips: ['購入当日に調理することを推奨', '冷凍保存で1ヶ月保存可能']
  },
  
  // 魚介類
  'サーモン': {
    category: '魚介類',
    expiryDays: 2,
    storage: '冷蔵' as const,
    nutritionalInfo: { calories: 208, protein: 22.1, carbs: 0, fat: 12.4 },
    tips: ['冷凍保存で2-3ヶ月保存可能', '生食の場合は新鮮さが重要']
  },
  'エビ': {
    category: '魚介類',
    expiryDays: 1,
    storage: '冷蔵' as const,
    nutritionalInfo: { calories: 99, protein: 18.8, carbs: 0.9, fat: 1.7 },
    tips: ['殻付きの方が保存性が良い', '冷凍保存で1ヶ月保存可能']
  },
  
  // 乳製品
  '牛乳': {
    category: '卵・乳製品',
    expiryDays: 7,
    storage: '冷蔵' as const,
    nutritionalInfo: { calories: 61, protein: 3.1, carbs: 4.8, fat: 3.3 },
    tips: ['開封後は3-4日以内に使用', '冷蔵庫の奥で保存']
  },
  'チーズ': {
    category: '卵・乳製品',
    expiryDays: 14,
    storage: '冷蔵' as const,
    nutritionalInfo: { calories: 113, protein: 7.0, carbs: 0.4, fat: 9.2 },
    tips: ['ラップで包んで保存', 'カビが生えた部分は取り除く']
  },
  
  // 主食
  '米': {
    category: '主食',
    expiryDays: 365,
    storage: 'その他' as const,
    nutritionalInfo: { calories: 356, protein: 6.8, carbs: 77.8, fat: 0.6 },
    tips: ['密閉容器で保存', '湿気を避ける']
  },
  'パン': {
    category: '主食',
    expiryDays: 3,
    storage: '冷蔵' as const,
    nutritionalInfo: { calories: 265, protein: 8.5, carbs: 49.4, fat: 3.2 },
    tips: ['冷凍保存で1ヶ月保存可能', '冷蔵保存は硬くなりやすい']
  }
};

// バーコードデータベース（実際のアプリでは外部APIを使用）
const BARCODE_DATABASE = {
  '4901234567890': {
    name: '明治おいしい牛乳 1L',
    category: '卵・乳製品',
    brand: '明治',
    expiryDays: 7,
    storage: '冷蔵' as const,
    nutritionalInfo: { calories: 61, protein: 3.1, carbs: 4.8, fat: 3.3 }
  },
  '4901234567891': {
    name: 'キユーピー マヨネーズ 500g',
    category: '調味料',
    brand: 'キユーピー',
    expiryDays: 90,
    storage: '冷蔵' as const,
    nutritionalInfo: { calories: 703, protein: 1.2, carbs: 0.6, fat: 75.0 }
  },
  '4901234567892': {
    name: '日清 カップヌードル 醤油',
    category: '主食',
    brand: '日清',
    expiryDays: 180,
    storage: 'その他' as const,
    nutritionalInfo: { calories: 378, protein: 10.8, carbs: 54.0, fat: 12.6 }
  }
};

export class AIIngredientService {
  private static instance: AIIngredientService;

  static getInstance(): AIIngredientService {
    if (!AIIngredientService.instance) {
      AIIngredientService.instance = new AIIngredientService();
    }
    return AIIngredientService.instance;
  }

  // 画像から食材を認識
  async recognizeFromImage(imageUri: string): Promise<IngredientRecognitionResult[]> {
    try {
      // 実際のアプリでは、ここでAI画像認識APIを呼び出します
      // 現在はモック実装として、ランダムに食材を返します
      
      await new Promise(resolve => setTimeout(resolve, 2000)); // AI処理のシミュレーション

      const ingredients = Object.keys(INGREDIENT_DATABASE);
      const randomIngredient = ingredients[Math.floor(Math.random() * ingredients.length)];
      const ingredientData = INGREDIENT_DATABASE[randomIngredient as keyof typeof INGREDIENT_DATABASE];

      const estimatedExpiry = new Date();
      estimatedExpiry.setDate(estimatedExpiry.getDate() + ingredientData.expiryDays);

      return [{
        name: randomIngredient,
        category: ingredientData.category,
        confidence: Math.random() * 0.3 + 0.7, // 70-100%の信頼度
        estimatedExpiry,
        nutritionalInfo: ingredientData.nutritionalInfo,
        suggestedStorage: ingredientData.storage,
        tips: ingredientData.tips
      }];
    } catch (error) {
      console.error('画像認識エラー:', error);
      throw new Error('食材の認識に失敗しました');
    }
  }

  // バーコードから食材を認識
  async recognizeFromBarcode(barcode: string): Promise<BarcodeRecognitionResult | null> {
    try {
      await new Promise(resolve => setTimeout(resolve, 1000)); // API呼び出しのシミュレーション

      const productData = BARCODE_DATABASE[barcode as keyof typeof BARCODE_DATABASE];
      
      if (!productData) {
        return null;
      }

      const estimatedExpiry = new Date();
      estimatedExpiry.setDate(estimatedExpiry.getDate() + productData.expiryDays);

      return {
        name: productData.name,
        category: productData.category,
        brand: productData.brand,
        estimatedExpiry,
        nutritionalInfo: productData.nutritionalInfo,
        suggestedStorage: productData.storage
      };
    } catch (error) {
      console.error('バーコード認識エラー:', error);
      throw new Error('バーコードの認識に失敗しました');
    }
  }

  // 食材名から類似食材を検索
  async searchSimilarIngredients(query: string): Promise<IngredientRecognitionResult[]> {
    try {
      const results: IngredientRecognitionResult[] = [];
      const queryLower = query.toLowerCase();

      for (const [name, data] of Object.entries(INGREDIENT_DATABASE)) {
        if (name.includes(query) || queryLower.includes(name.toLowerCase())) {
          const estimatedExpiry = new Date();
          estimatedExpiry.setDate(estimatedExpiry.getDate() + data.expiryDays);

          results.push({
            name,
            category: data.category,
            confidence: 0.9, // 手動検索なので高信頼度
            estimatedExpiry,
            nutritionalInfo: data.nutritionalInfo,
            suggestedStorage: data.storage,
            tips: data.tips
          });
        }
      }

      return results.slice(0, 5); // 最大5件まで返す
    } catch (error) {
      console.error('食材検索エラー:', error);
      throw new Error('食材の検索に失敗しました');
    }
  }

  // 食材の賞味期限を推定
  estimateExpiryDate(ingredientName: string, purchaseDate?: Date): Date {
    const ingredientData = INGREDIENT_DATABASE[ingredientName as keyof typeof INGREDIENT_DATABASE];
    
    if (!ingredientData) {
      // データベースにない場合は一般的な期間を設定
      const estimatedExpiry = new Date();
      estimatedExpiry.setDate(estimatedExpiry.getDate() + 7); // デフォルト7日
      return estimatedExpiry;
    }

    const baseDate = purchaseDate || new Date();
    const estimatedExpiry = new Date(baseDate);
    estimatedExpiry.setDate(estimatedExpiry.getDate() + ingredientData.expiryDays);
    
    return estimatedExpiry;
  }

  // 食材の保存方法を提案
  getStorageSuggestion(ingredientName: string): '冷蔵' | '冷凍' | 'その他' {
    const ingredientData = INGREDIENT_DATABASE[ingredientName as keyof typeof INGREDIENT_DATABASE];
    return ingredientData?.storage || '冷蔵';
  }

  // 食材の保存のコツを取得
  getStorageTips(ingredientName: string): string[] {
    const ingredientData = INGREDIENT_DATABASE[ingredientName as keyof typeof INGREDIENT_DATABASE];
    return ingredientData?.tips || ['冷蔵庫で保存してください'];
  }

  // 食材の栄養情報を取得
  getNutritionalInfo(ingredientName: string) {
    const ingredientData = INGREDIENT_DATABASE[ingredientName as keyof typeof INGREDIENT_DATABASE];
    return ingredientData?.nutritionalInfo || null;
  }

  // 冷蔵庫の食材を分析して不足している食材を提案
  async suggestMissingIngredients(currentIngredients: FridgeItem[]): Promise<string[]> {
    try {
      const currentCategories = new Set(currentIngredients.map(item => item.category));
      const suggestions: string[] = [];

      // 各カテゴリから代表的な食材を提案
      const categorySuggestions = {
        '野菜': ['にんじん', 'たまねぎ', 'じゃがいも', 'キャベツ'],
        '肉類': ['鶏胸肉', '豚ロース'],
        '魚介類': ['サーモン', 'エビ'],
        '卵・乳製品': ['牛乳', 'チーズ'],
        '主食': ['米', 'パン'],
        '調味料': ['塩', '醤油', 'みりん']
      };

      for (const [category, ingredients] of Object.entries(categorySuggestions)) {
        if (!currentCategories.has(category)) {
          suggestions.push(...ingredients.slice(0, 2)); // カテゴリごとに最大2つ提案
        }
      }

      return suggestions.slice(0, 6); // 最大6つまで提案
    } catch (error) {
      console.error('食材提案エラー:', error);
      return [];
    }
  }
}

export const aiIngredientService = AIIngredientService.getInstance();
