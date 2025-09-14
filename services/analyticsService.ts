import { FridgeItem } from '../types';

// 分析データの型定義
export interface ConsumptionPattern {
  category: string;
  averageDaysToConsume: number;
  consumptionRate: number; // 0-1の値
  wasteRate: number; // 0-1の値
}

export interface WasteAnalysis {
  totalWastedItems: number;
  wasteByCategory: { [category: string]: number };
  wasteRate: number;
  costOfWaste: number;
  commonWasteReasons: string[];
}

export interface PurchaseFrequency {
  ingredient: string;
  frequency: number; // 日数
  lastPurchase: Date;
  nextSuggestedPurchase: Date;
  averageQuantity: number;
}

export interface CostAnalysis {
  totalSpent: number;
  averageCostPerItem: number;
  costByCategory: { [category: string]: number };
  monthlyTrend: { month: string; cost: number }[];
  savingsOpportunities: string[];
}

export interface ShoppingOptimization {
  suggestedItems: {
    name: string;
    category: string;
    reason: string;
    priority: 'high' | 'medium' | 'low';
  }[];
  bulkBuyRecommendations: string[];
  seasonalRecommendations: string[];
}

export interface AnalyticsDashboard {
  consumptionPatterns: ConsumptionPattern[];
  wasteAnalysis: WasteAnalysis;
  purchaseFrequencies: PurchaseFrequency[];
  costAnalysis: CostAnalysis;
  shoppingOptimization: ShoppingOptimization;
  insights: string[];
}

// 模擬データ（実際のアプリではFirebaseから取得）
const MOCK_PURCHASE_HISTORY = [
  { name: 'にんじん', category: '野菜', date: new Date('2024-01-01'), cost: 150, quantity: 5 },
  { name: '鶏胸肉', category: '肉類', date: new Date('2024-01-02'), cost: 400, quantity: 2 },
  { name: '牛乳', category: '卵・乳製品', date: new Date('2024-01-03'), cost: 200, quantity: 1 },
  { name: '米', category: '主食', date: new Date('2024-01-04'), cost: 500, quantity: 1 },
  { name: 'キャベツ', category: '野菜', date: new Date('2024-01-05'), cost: 120, quantity: 1 },
  { name: 'サーモン', category: '魚介類', date: new Date('2024-01-06'), cost: 600, quantity: 2 },
  { name: 'トマト', category: '野菜', date: new Date('2024-01-07'), cost: 200, quantity: 3 },
  { name: 'チーズ', category: '卵・乳製品', date: new Date('2024-01-08'), cost: 300, quantity: 1 },
  { name: 'パン', category: '主食', date: new Date('2024-01-09'), cost: 150, quantity: 1 },
  { name: 'エビ', category: '魚介類', date: new Date('2024-01-10'), cost: 800, quantity: 1 }
];

const MOCK_CONSUMPTION_HISTORY = [
  { name: 'にんじん', category: '野菜', consumedDate: new Date('2024-01-03'), wasted: false },
  { name: '鶏胸肉', category: '肉類', consumedDate: new Date('2024-01-04'), wasted: false },
  { name: '牛乳', category: '卵・乳製品', consumedDate: new Date('2024-01-05'), wasted: false },
  { name: 'キャベツ', category: '野菜', consumedDate: new Date('2024-01-08'), wasted: true },
  { name: 'トマト', category: '野菜', consumedDate: new Date('2024-01-10'), wasted: false },
  { name: 'チーズ', category: '卵・乳製品', consumedDate: new Date('2024-01-12'), wasted: false }
];

export class AnalyticsService {
  private static instance: AnalyticsService;

  static getInstance(): AnalyticsService {
    if (!AnalyticsService.instance) {
      AnalyticsService.instance = new AnalyticsService();
    }
    return AnalyticsService.instance;
  }

  // 包括的な分析ダッシュボードを生成
  async generateDashboard(currentIngredients: FridgeItem[]): Promise<AnalyticsDashboard> {
    try {
      const consumptionPatterns = await this.analyzeConsumptionPatterns();
      const wasteAnalysis = await this.analyzeWaste();
      const purchaseFrequencies = await this.analyzePurchaseFrequency();
      const costAnalysis = await this.analyzeCosts();
      const shoppingOptimization = await this.generateShoppingOptimization(currentIngredients);
      const insights = this.generateInsights(consumptionPatterns, wasteAnalysis, costAnalysis);

      return {
        consumptionPatterns,
        wasteAnalysis,
        purchaseFrequencies,
        costAnalysis,
        shoppingOptimization,
        insights
      };
    } catch (error) {
      console.error('分析ダッシュボード生成エラー:', error);
      throw new Error('分析データの生成に失敗しました');
    }
  }

  // 消費パターン分析
  async analyzeConsumptionPatterns(): Promise<ConsumptionPattern[]> {
    try {
      const categories = [...new Set(MOCK_CONSUMPTION_HISTORY.map(item => item.category))];
      const patterns: ConsumptionPattern[] = [];

      for (const category of categories) {
        const categoryItems = MOCK_CONSUMPTION_HISTORY.filter(item => item.category === category);
        const totalItems = categoryItems.length;
        const wastedItems = categoryItems.filter(item => item.wasted).length;
        
        const wasteRate = totalItems > 0 ? wastedItems / totalItems : 0;
        const consumptionRate = 1 - wasteRate;
        
        // 平均消費日数を計算（模擬データ）
        const averageDaysToConsume = this.calculateAverageConsumptionDays(category);

        patterns.push({
          category,
          averageDaysToConsume,
          consumptionRate,
          wasteRate
        });
      }

      return patterns;
    } catch (error) {
      console.error('消費パターン分析エラー:', error);
      return [];
    }
  }

  // 廃棄率分析
  async analyzeWaste(): Promise<WasteAnalysis> {
    try {
      const totalItems = MOCK_CONSUMPTION_HISTORY.length;
      const wastedItems = MOCK_CONSUMPTION_HISTORY.filter(item => item.wasted);
      
      const wasteByCategory: { [category: string]: number } = {};
      const categories = [...new Set(wastedItems.map(item => item.category))];
      
      for (const category of categories) {
        wasteByCategory[category] = wastedItems.filter(item => item.category === category).length;
      }

      const wasteRate = totalItems > 0 ? wastedItems.length / totalItems : 0;
      const costOfWaste = this.calculateWasteCost(wastedItems);
      
      const commonWasteReasons = [
        '期限切れ',
        '腐敗',
        '購入量過多',
        '調理計画なし'
      ];

      return {
        totalWastedItems: wastedItems.length,
        wasteByCategory,
        wasteRate,
        costOfWaste,
        commonWasteReasons
      };
    } catch (error) {
      console.error('廃棄率分析エラー:', error);
      throw new Error('廃棄率の分析に失敗しました');
    }
  }

  // 購入頻度分析
  async analyzePurchaseFrequency(): Promise<PurchaseFrequency[]> {
    try {
      const ingredients = [...new Set(MOCK_PURCHASE_HISTORY.map(item => item.name))];
      const frequencies: PurchaseFrequency[] = [];

      for (const ingredient of ingredients) {
        const purchases = MOCK_PURCHASE_HISTORY
          .filter(item => item.name === ingredient)
          .sort((a, b) => a.date.getTime() - b.date.getTime());

        if (purchases.length < 2) continue;

        // 購入間隔を計算
        const intervals: number[] = [];
        for (let i = 1; i < purchases.length; i++) {
          const interval = (purchases[i].date.getTime() - purchases[i-1].date.getTime()) / (1000 * 60 * 60 * 24);
          intervals.push(interval);
        }

        const averageFrequency = intervals.reduce((sum, interval) => sum + interval, 0) / intervals.length;
        const lastPurchase = purchases[purchases.length - 1].date;
        const nextSuggestedPurchase = new Date(lastPurchase.getTime() + averageFrequency * 24 * 60 * 60 * 1000);
        const averageQuantity = purchases.reduce((sum, purchase) => sum + purchase.quantity, 0) / purchases.length;

        frequencies.push({
          ingredient,
          frequency: Math.round(averageFrequency),
          lastPurchase,
          nextSuggestedPurchase,
          averageQuantity: Math.round(averageQuantity * 10) / 10
        });
      }

      return frequencies.sort((a, b) => a.frequency - b.frequency);
    } catch (error) {
      console.error('購入頻度分析エラー:', error);
      return [];
    }
  }

  // コスト分析
  async analyzeCosts(): Promise<CostAnalysis> {
    try {
      const totalSpent = MOCK_PURCHASE_HISTORY.reduce((sum, item) => sum + item.cost, 0);
      const averageCostPerItem = totalSpent / MOCK_PURCHASE_HISTORY.length;

      const costByCategory: { [category: string]: number } = {};
      const categories = [...new Set(MOCK_PURCHASE_HISTORY.map(item => item.category))];
      
      for (const category of categories) {
        costByCategory[category] = MOCK_PURCHASE_HISTORY
          .filter(item => item.category === category)
          .reduce((sum, item) => sum + item.cost, 0);
      }

      // 月別トレンド（模擬データ）
      const monthlyTrend = [
        { month: '2024-01', cost: totalSpent * 0.8 },
        { month: '2024-02', cost: totalSpent * 1.2 },
        { month: '2024-03', cost: totalSpent * 0.9 }
      ];

      const savingsOpportunities = [
        'まとめ買いで割引を活用',
        '季節野菜を積極的に使用',
        '期限切れ食材を減らす',
        '冷凍保存を活用'
      ];

      return {
        totalSpent,
        averageCostPerItem: Math.round(averageCostPerItem),
        costByCategory,
        monthlyTrend,
        savingsOpportunities
      };
    } catch (error) {
      console.error('コスト分析エラー:', error);
      throw new Error('コスト分析に失敗しました');
    }
  }

  // ショッピング最適化提案
  async generateShoppingOptimization(currentIngredients: FridgeItem[]): Promise<ShoppingOptimization> {
    try {
      const purchaseFrequencies = await this.analyzePurchaseFrequency();
      const currentDate = new Date();
      
      const suggestedItems = purchaseFrequencies
        .filter(freq => currentDate >= freq.nextSuggestedPurchase)
        .map(freq => ({
          name: freq.ingredient,
          category: this.getCategoryByName(freq.ingredient),
          reason: `定期的な購入時期です（${freq.frequency}日間隔）`,
          priority: 'high' as const
        }));

      // 期限切れ予測の食材を追加
      const expiringItems = currentIngredients.filter(item => {
        if (!item.expiry) return false;
        const expiryDate = new Date(item.expiry);
        const daysUntil = Math.ceil((expiryDate.getTime() - currentDate.getTime()) / (1000 * 60 * 60 * 24));
        return daysUntil <= 2;
      });

      for (const item of expiringItems) {
        suggestedItems.push({
          name: item.name,
          category: item.category,
          reason: '期限が近い食材の代替品',
          priority: 'medium' as const
        });
      }

      const bulkBuyRecommendations = [
        '米（長期保存可能）',
        '冷凍野菜（使い勝手が良い）',
        '調味料（まとめ買いで割引）'
      ];

      const currentMonth = new Date().getMonth() + 1;
      const seasonalRecommendations = this.getSeasonalRecommendations(currentMonth);

      return {
        suggestedItems,
        bulkBuyRecommendations,
        seasonalRecommendations
      };
    } catch (error) {
      console.error('ショッピング最適化エラー:', error);
      throw new Error('ショッピング最適化の生成に失敗しました');
    }
  }

  // インサイト生成
  private generateInsights(
    consumptionPatterns: ConsumptionPattern[],
    wasteAnalysis: WasteAnalysis,
    costAnalysis: CostAnalysis
  ): string[] {
    const insights: string[] = [];

    // 廃棄率のインサイト
    if (wasteAnalysis.wasteRate > 0.2) {
      insights.push(`廃棄率が${Math.round(wasteAnalysis.wasteRate * 100)}%と高めです。購入量の調整を検討してください。`);
    }

    // 消費パターンのインサイト
    const slowConsumingCategory = consumptionPatterns.find(p => p.averageDaysToConsume > 10);
    if (slowConsumingCategory) {
      insights.push(`${slowConsumingCategory.category}の消費が遅い傾向があります。レシピ提案を活用してみてください。`);
    }

    // コストのインサイト
    const expensiveCategory = Object.entries(costAnalysis.costByCategory)
      .sort(([,a], [,b]) => b - a)[0];
    if (expensiveCategory) {
      insights.push(`${expensiveCategory[0]}の支出が最も多く、月額${expensiveCategory[1]}円です。`);
    }

    // 季節のインサイト
    const currentMonth = new Date().getMonth() + 1;
    const seasonalItems = this.getSeasonalRecommendations(currentMonth);
    if (seasonalItems.length > 0) {
      insights.push(`今月は${seasonalItems.join('、')}が旬です。お得に購入できます。`);
    }

    return insights;
  }

  // 平均消費日数を計算
  private calculateAverageConsumptionDays(category: string): number {
    const categoryData = MOCK_CONSUMPTION_HISTORY.filter(item => item.category === category);
    if (categoryData.length === 0) return 7;

    // 模擬データとして、カテゴリごとの平均消費日数を設定
    const averageDaysByCategory: { [key: string]: number } = {
      '野菜': 5,
      '肉類': 3,
      '魚介類': 2,
      '卵・乳製品': 4,
      '主食': 15,
      '調味料': 30
    };

    return averageDaysByCategory[category] || 7;
  }

  // 廃棄コストを計算
  private calculateWasteCost(wastedItems: any[]): number {
    // 廃棄された食材の平均コストを計算
    const averageCostPerItem = MOCK_PURCHASE_HISTORY.reduce((sum, item) => sum + item.cost, 0) / MOCK_PURCHASE_HISTORY.length;
    return Math.round(wastedItems.length * averageCostPerItem);
  }

  // 食材名からカテゴリを取得
  private getCategoryByName(name: string): string {
    const item = MOCK_PURCHASE_HISTORY.find(item => item.name === name);
    return item?.category || 'その他';
  }

  // 季節別推奨食材
  private getSeasonalRecommendations(month: number): string[] {
    if (month >= 3 && month <= 5) {
      return ['春キャベツ', '新玉ねぎ', 'アスパラガス', 'いちご'];
    } else if (month >= 6 && month <= 8) {
      return ['トマト', 'きゅうり', 'なす', 'とうもろこし'];
    } else if (month >= 9 && month <= 11) {
      return ['さつまいも', 'かぼちゃ', 'りんご', '柿'];
    } else {
      return ['大根', '白菜', 'みかん', 'ブロッコリー'];
    }
  }

  // レポート生成
  async generateReport(): Promise<string> {
    try {
      const dashboard = await this.generateDashboard([]);
      
      let report = '=== 冷蔵庫管理分析レポート ===\n\n';
      
      report += `📊 廃棄率: ${Math.round(dashboard.wasteAnalysis.wasteRate * 100)}%\n`;
      report += `💰 廃棄による損失: ${dashboard.wasteAnalysis.costOfWaste}円\n\n`;
      
      report += '📈 消費パターン:\n';
      for (const pattern of dashboard.consumptionPatterns) {
        report += `  ${pattern.category}: 平均${pattern.averageDaysToConsume}日で消費\n`;
      }
      
      report += '\n💡 推奨事項:\n';
      for (const insight of dashboard.insights) {
        report += `  • ${insight}\n`;
      }
      
      return report;
    } catch (error) {
      console.error('レポート生成エラー:', error);
      throw new Error('レポートの生成に失敗しました');
    }
  }
}

export const analyticsService = AnalyticsService.getInstance();