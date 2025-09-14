import { FridgeItem } from '../types';

// レシピの型定義
export interface Recipe {
  id: string;
  name: string;
  description: string;
  ingredients: RecipeIngredient[];
  instructions: string[];
  cookingTime: number; // 分
  difficulty: 'easy' | 'medium' | 'hard';
  servings: number;
  nutritionalInfo: {
    calories: number;
    protein: number;
    carbs: number;
    fat: number;
  };
  tags: string[];
  imageUrl?: string;
  rating?: number;
}

export interface RecipeIngredient {
  name: string;
  amount: string;
  unit: string;
  required: boolean; // 必須食材かどうか
}

export interface RecipeSuggestion {
  recipe: Recipe;
  matchScore: number; // 0-100のスコア
  missingIngredients: string[];
  expiringIngredients: string[];
  reason: string; // 推奨理由
}

// レシピデータベース（実際のアプリでは外部APIを使用）
const RECIPE_DATABASE: Recipe[] = [
  {
    id: '1',
    name: 'にんじんのきんぴら',
    description: '定番の副菜。甘辛い味付けでご飯が進みます。',
    ingredients: [
      { name: 'にんじん', amount: '2', unit: '本', required: true },
      { name: 'ごま油', amount: '1', unit: '大さじ', required: true },
      { name: '醤油', amount: '2', unit: '大さじ', required: true },
      { name: 'みりん', amount: '1', unit: '大さじ', required: true },
      { name: '砂糖', amount: '1', unit: '小さじ', required: false }
    ],
    instructions: [
      'にんじんを千切りにする',
      'フライパンにごま油を熱し、にんじんを炒める',
      '醤油、みりん、砂糖で調味する',
      '水分がなくなるまで炒める'
    ],
    cookingTime: 15,
    difficulty: 'easy',
    servings: 2,
    nutritionalInfo: { calories: 120, protein: 2.1, carbs: 18.5, fat: 4.2 },
    tags: ['副菜', '和食', '野菜', '簡単']
  },
  {
    id: '2',
    name: '親子丼',
    description: '卵と鶏肉の定番料理。温かいご飯の上にのせて。',
    ingredients: [
      { name: '鶏胸肉', amount: '200', unit: 'g', required: true },
      { name: '卵', amount: '3', unit: '個', required: true },
      { name: 'たまねぎ', amount: '1/2', unit: '個', required: true },
      { name: '醤油', amount: '3', unit: '大さじ', required: true },
      { name: 'みりん', amount: '2', unit: '大さじ', required: true },
      { name: 'だし汁', amount: '200', unit: 'ml', required: true },
      { name: '米', amount: '2', unit: '合', required: true }
    ],
    instructions: [
      '鶏胸肉を一口大に切る',
      'たまねぎを薄切りにする',
      'だし汁に醤油、みりんを加えて煮立てる',
      '鶏肉とたまねぎを加えて煮る',
      '溶き卵を加えて半熟にする',
      'ご飯の上にのせる'
    ],
    cookingTime: 20,
    difficulty: 'medium',
    servings: 2,
    nutritionalInfo: { calories: 580, protein: 42.1, carbs: 45.2, fat: 18.3 },
    tags: ['丼物', '和食', '卵', '鶏肉', '主食']
  },
  {
    id: '3',
    name: 'サーモンのムニエル',
    description: 'フランス料理の定番。バターの香りが食欲をそそります。',
    ingredients: [
      { name: 'サーモン', amount: '2', unit: '切れ', required: true },
      { name: 'バター', amount: '20', unit: 'g', required: true },
      { name: 'レモン', amount: '1/2', unit: '個', required: false },
      { name: '塩', amount: '少々', unit: '', required: true },
      { name: 'こしょう', amount: '少々', unit: '', required: true },
      { name: '小麦粉', amount: '適量', unit: '', required: true }
    ],
    instructions: [
      'サーモンに塩こしょうを振る',
      '小麦粉をまぶす',
      'フライパンにバターを熱する',
      'サーモンを中火で焼く',
      '両面に焼き色がついたら完成',
      'レモンを絞ってかける'
    ],
    cookingTime: 15,
    difficulty: 'medium',
    servings: 2,
    nutritionalInfo: { calories: 320, protein: 28.5, carbs: 8.2, fat: 18.6 },
    tags: ['魚料理', '洋食', 'フランス料理', 'メイン']
  },
  {
    id: '4',
    name: 'キャベツの塩昆布和え',
    description: 'さっぱりとした副菜。塩昆布の旨味が効いています。',
    ingredients: [
      { name: 'キャベツ', amount: '1/4', unit: '個', required: true },
      { name: '塩昆布', amount: '10', unit: 'g', required: true },
      { name: 'ごま油', amount: '1', unit: '小さじ', required: false }
    ],
    instructions: [
      'キャベツを細切りにする',
      '塩昆布と混ぜ合わせる',
      'ごま油を加えて和える',
      'しばらく置いて味をなじませる'
    ],
    cookingTime: 10,
    difficulty: 'easy',
    servings: 2,
    nutritionalInfo: { calories: 45, protein: 2.1, carbs: 8.2, fat: 1.8 },
    tags: ['副菜', '和食', '野菜', '簡単', 'ヘルシー']
  },
  {
    id: '5',
    name: 'トマトとチーズのサラダ',
    description: 'フレッシュなトマトとチーズの組み合わせ。',
    ingredients: [
      { name: 'トマト', amount: '2', unit: '個', required: true },
      { name: 'チーズ', amount: '50', unit: 'g', required: true },
      { name: 'オリーブオイル', amount: '2', unit: '大さじ', required: false },
      { name: '塩', amount: '少々', unit: '', required: true },
      { name: 'こしょう', amount: '少々', unit: '', required: true },
      { name: 'バジル', amount: '適量', unit: '', required: false }
    ],
    instructions: [
      'トマトを輪切りにする',
      'チーズを細かく切る',
      '皿にトマトを並べる',
      'チーズをのせる',
      'オリーブオイル、塩、こしょうをかける',
      'バジルを散らす'
    ],
    cookingTime: 10,
    difficulty: 'easy',
    servings: 2,
    nutritionalInfo: { calories: 180, protein: 8.2, carbs: 12.5, fat: 12.8 },
    tags: ['サラダ', '洋食', '野菜', 'チーズ', '簡単']
  },
  {
    id: '6',
    name: 'エビのガーリックバター炒め',
    description: 'にんにくの香りが食欲をそそるエビ料理。',
    ingredients: [
      { name: 'エビ', amount: '200', unit: 'g', required: true },
      { name: 'にんにく', amount: '2', unit: '片', required: true },
      { name: 'バター', amount: '20', unit: 'g', required: true },
      { name: '醤油', amount: '1', unit: '大さじ', required: true },
      { name: '酒', amount: '1', unit: '大さじ', required: true },
      { name: 'パセリ', amount: '適量', unit: '', required: false }
    ],
    instructions: [
      'エビの背わたを取り除く',
      'にんにくをみじん切りにする',
      'フライパンにバターを熱し、にんにくを炒める',
      'エビを加えて炒める',
      '醤油と酒で調味する',
      'パセリを散らして完成'
    ],
    cookingTime: 15,
    difficulty: 'medium',
    servings: 2,
    nutritionalInfo: { calories: 180, protein: 18.5, carbs: 2.1, fat: 10.2 },
    tags: ['魚料理', '洋食', 'エビ', 'メイン', 'ガーリック']
  }
];

export class RecipeSuggestionService {
  private static instance: RecipeSuggestionService;
  private userPreferences: {
    favoriteIngredients: string[];
    dislikedIngredients: string[];
    preferredCuisine: string[];
    dietaryRestrictions: string[];
  } = {
    favoriteIngredients: [],
    dislikedIngredients: [],
    preferredCuisine: [],
    dietaryRestrictions: []
  };

  static getInstance(): RecipeSuggestionService {
    if (!RecipeSuggestionService.instance) {
      RecipeSuggestionService.instance = new RecipeSuggestionService();
    }
    return RecipeSuggestionService.instance;
  }

  // 冷蔵庫の食材に基づくレシピ提案
  async suggestRecipes(
    availableIngredients: FridgeItem[],
    maxSuggestions: number = 5
  ): Promise<RecipeSuggestion[]> {
    try {
      const suggestions: RecipeSuggestion[] = [];
      const ingredientNames = availableIngredients.map(item => item.name);
      const expiringIngredients = this.getExpiringIngredients(availableIngredients);

      for (const recipe of RECIPE_DATABASE) {
        const suggestion = this.calculateRecipeMatch(
          recipe,
          availableIngredients,
          ingredientNames,
          expiringIngredients
        );

        if (suggestion.matchScore > 30) { // 30%以上のマッチ率
          suggestions.push(suggestion);
        }
      }

      // スコア順でソート
      suggestions.sort((a, b) => b.matchScore - a.matchScore);

      return suggestions.slice(0, maxSuggestions);
    } catch (error) {
      console.error('レシピ提案エラー:', error);
      throw new Error('レシピの提案に失敗しました');
    }
  }

  // 期限が近い食材を優先したレシピ提案
  async suggestRecipesForExpiringIngredients(
    availableIngredients: FridgeItem[],
    daysUntilExpiry: number = 3
  ): Promise<RecipeSuggestion[]> {
    try {
      const expiringIngredients = availableIngredients.filter(item => {
        if (!item.expiry) return false;
        const expiryDate = new Date(item.expiry);
        const daysUntil = Math.ceil((expiryDate.getTime() - new Date().getTime()) / (1000 * 60 * 60 * 24));
        return daysUntil <= daysUntilExpiry && daysUntil >= 0;
      });

      if (expiringIngredients.length === 0) {
        return [];
      }

      const suggestions: RecipeSuggestion[] = [];
      const ingredientNames = availableIngredients.map(item => item.name);
      const expiringNames = expiringIngredients.map(item => item.name);

      for (const recipe of RECIPE_DATABASE) {
        const suggestion = this.calculateRecipeMatch(
          recipe,
          availableIngredients,
          ingredientNames,
          expiringNames
        );

        // 期限切れ食材を使用するレシピを優先
        if (suggestion.expiringIngredients.length > 0 && suggestion.matchScore > 20) {
          suggestions.push(suggestion);
        }
      }

      // 期限切れ食材の使用数順でソート
      suggestions.sort((a, b) => b.expiringIngredients.length - a.expiringIngredients.length);

      return suggestions.slice(0, 3);
    } catch (error) {
      console.error('期限切れ食材レシピ提案エラー:', error);
      throw new Error('期限切れ食材のレシピ提案に失敗しました');
    }
  }

  // 栄養バランスを考慮したレシピ提案
  async suggestBalancedRecipes(
    availableIngredients: FridgeItem[],
    targetCalories: number = 600
  ): Promise<RecipeSuggestion[]> {
    try {
      const suggestions = await this.suggestRecipes(availableIngredients, 10);
      
      // カロリーが目標値に近いレシピを優先
      const balancedSuggestions = suggestions.map(suggestion => {
        const calorieDiff = Math.abs(suggestion.recipe.nutritionalInfo.calories - targetCalories);
        const balanceScore = Math.max(0, 100 - (calorieDiff / targetCalories * 100));
        
        return {
          ...suggestion,
          matchScore: (suggestion.matchScore + balanceScore) / 2,
          reason: `${suggestion.reason}（カロリー: ${suggestion.recipe.nutritionalInfo.calories}kcal）`
        };
      });

      balancedSuggestions.sort((a, b) => b.matchScore - a.matchScore);
      return balancedSuggestions.slice(0, 5);
    } catch (error) {
      console.error('栄養バランスレシピ提案エラー:', error);
      throw new Error('栄養バランスを考慮したレシピ提案に失敗しました');
    }
  }

  // ユーザーの好みを学習
  updateUserPreferences(preferences: Partial<typeof this.userPreferences>) {
    this.userPreferences = { ...this.userPreferences, ...preferences };
  }

  // ユーザーの好みに基づくレシピ提案
  async suggestPersonalizedRecipes(
    availableIngredients: FridgeItem[]
  ): Promise<RecipeSuggestion[]> {
    try {
      const suggestions = await this.suggestRecipes(availableIngredients, 10);
      
      const personalizedSuggestions = suggestions.map(suggestion => {
        let personalScore = suggestion.matchScore;
        
        // 好きな食材のボーナス
        const favoriteBonus = suggestion.recipe.ingredients.filter(
          ingredient => this.userPreferences.favoriteIngredients.includes(ingredient.name)
        ).length * 10;
        
        // 嫌いな食材のペナルティ
        const dislikePenalty = suggestion.recipe.ingredients.filter(
          ingredient => this.userPreferences.dislikedIngredients.includes(ingredient.name)
        ).length * 20;
        
        personalScore = Math.max(0, personalScore + favoriteBonus - dislikePenalty);
        
        return {
          ...suggestion,
          matchScore: personalScore
        };
      });

      personalizedSuggestions.sort((a, b) => b.matchScore - a.matchScore);
      return personalizedSuggestions.slice(0, 5);
    } catch (error) {
      console.error('個人化レシピ提案エラー:', error);
      throw new Error('個人化レシピ提案に失敗しました');
    }
  }

  // レシピのマッチ度を計算
  private calculateRecipeMatch(
    recipe: Recipe,
    availableIngredients: FridgeItem[],
    ingredientNames: string[],
    expiringIngredients: string[]
  ): RecipeSuggestion {
    const requiredIngredients = recipe.ingredients.filter(ingredient => ingredient.required);
    const optionalIngredients = recipe.ingredients.filter(ingredient => !ingredient.required);
    
    const availableRequired = requiredIngredients.filter(
      ingredient => ingredientNames.includes(ingredient.name)
    );
    const availableOptional = optionalIngredients.filter(
      ingredient => ingredientNames.includes(ingredient.name)
    );
    
    const missingIngredients = requiredIngredients
      .filter(ingredient => !ingredientNames.includes(ingredient.name))
      .map(ingredient => ingredient.name);
    
    const recipeExpiringIngredients = recipe.ingredients
      .filter(ingredient => expiringIngredients.includes(ingredient.name))
      .map(ingredient => ingredient.name);
    
    // スコア計算
    const requiredScore = (availableRequired.length / requiredIngredients.length) * 70;
    const optionalScore = (availableOptional.length / Math.max(optionalIngredients.length, 1)) * 20;
    const expiringBonus = recipeExpiringIngredients.length * 10;
    
    const matchScore = Math.min(100, requiredScore + optionalScore + expiringBonus);
    
    // 推奨理由を生成
    let reason = '';
    if (recipeExpiringIngredients.length > 0) {
      reason = `期限が近い食材（${recipeExpiringIngredients.join('、')}）を使用`;
    } else if (missingIngredients.length === 0) {
      reason = 'すべての材料が揃っています';
    } else if (missingIngredients.length <= 2) {
      reason = `材料がほぼ揃っています（不足: ${missingIngredients.join('、')}）`;
    } else {
      reason = `一部の材料が不足しています（不足: ${missingIngredients.join('、')}）`;
    }
    
    return {
      recipe,
      matchScore,
      missingIngredients,
      expiringIngredients: recipeExpiringIngredients,
      reason
    };
  }

  // 期限が近い食材を取得
  private getExpiringIngredients(ingredients: FridgeItem[]): string[] {
    const now = new Date();
    return ingredients
      .filter(item => {
        if (!item.expiry) return false;
        const expiryDate = new Date(item.expiry);
        const daysUntil = Math.ceil((expiryDate.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
        return daysUntil <= 3 && daysUntil >= 0;
      })
      .map(item => item.name);
  }

  // レシピの詳細を取得
  getRecipeById(id: string): Recipe | null {
    return RECIPE_DATABASE.find(recipe => recipe.id === id) || null;
  }

  // カテゴリ別レシピを取得
  getRecipesByCategory(category: string): Recipe[] {
    return RECIPE_DATABASE.filter(recipe => 
      recipe.tags.includes(category) || 
      recipe.ingredients.some(ingredient => ingredient.name.includes(category))
    );
  }

  // 料理時間別レシピを取得
  getRecipesByCookingTime(maxTime: number): Recipe[] {
    return RECIPE_DATABASE.filter(recipe => recipe.cookingTime <= maxTime);
  }

  // 難易度別レシピを取得
  getRecipesByDifficulty(difficulty: 'easy' | 'medium' | 'hard'): Recipe[] {
    return RECIPE_DATABASE.filter(recipe => recipe.difficulty === difficulty);
  }
}

export const recipeSuggestionService = RecipeSuggestionService.getInstance();
