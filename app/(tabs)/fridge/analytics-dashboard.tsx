import { AppColors } from '@/constants/Colors';
import { useFridgeData } from '@/hooks/useFirebaseData';
import { AnalyticsDashboard, analyticsService } from '@/services/analyticsService';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { Alert, Dimensions, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

const { width } = Dimensions.get('window');

export default function AnalyticsDashboardScreen() {
  const router = useRouter();
  const { items: ingredients } = useFridgeData();
  const [dashboard, setDashboard] = useState<AnalyticsDashboard | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadAnalytics();
  }, [ingredients]);

  const loadAnalytics = async () => {
    setLoading(true);
    try {
      const data = await analyticsService.generateDashboard(ingredients);
      setDashboard(data);
    } catch (error) {
      console.error('分析データ読み込みエラー:', error);
      Alert.alert('エラー', '分析データの読み込みに失敗しました');
    } finally {
      setLoading(false);
    }
  };

  const renderStatCard = (title: string, value: string, icon: string, color: string, subtitle?: string) => (
    <View style={styles.statCard}>
      <LinearGradient
        colors={[color, color + '80']}
        style={styles.statCardGradient}
      >
        <View style={styles.statCardHeader}>
          <MaterialCommunityIcons name={icon as any} size={24} color="#fff" />
          <Text style={styles.statCardTitle}>{title}</Text>
        </View>
        <Text style={styles.statCardValue}>{value}</Text>
        {subtitle && <Text style={styles.statCardSubtitle}>{subtitle}</Text>}
      </LinearGradient>
    </View>
  );

  const renderConsumptionPattern = (pattern: any) => (
    <View key={pattern.category} style={styles.patternCard}>
      <View style={styles.patternHeader}>
        <Text style={styles.patternCategory}>{pattern.category}</Text>
        <View style={styles.patternScore}>
          <Text style={styles.patternScoreText}>
            {Math.round(pattern.consumptionRate * 100)}%
          </Text>
        </View>
      </View>
      <View style={styles.patternDetails}>
        <View style={styles.patternDetail}>
          <MaterialCommunityIcons name="clock-outline" size={16} color={AppColors.text.secondary} />
          <Text style={styles.patternDetailText}>
            平均消費日数: {pattern.averageDaysToConsume}日
          </Text>
        </View>
        <View style={styles.patternDetail}>
          <MaterialCommunityIcons name="trash-can-outline" size={16} color={AppColors.status.error} />
          <Text style={styles.patternDetailText}>
            廃棄率: {Math.round(pattern.wasteRate * 100)}%
          </Text>
        </View>
      </View>
      <View style={styles.patternProgress}>
        <View style={styles.progressBar}>
          <View 
            style={[
              styles.progressFill, 
              { 
                width: `${pattern.consumptionRate * 100}%`,
                backgroundColor: pattern.consumptionRate > 0.8 ? AppColors.status.success : 
                                pattern.consumptionRate > 0.6 ? AppColors.status.warning : AppColors.status.error
              }
            ]} 
          />
        </View>
      </View>
    </View>
  );

  const renderWasteAnalysis = () => {
    if (!dashboard?.wasteAnalysis) return null;

    const { wasteAnalysis } = dashboard;
    
    return (
      <View style={styles.sectionCard}>
        <View style={styles.sectionHeader}>
          <MaterialCommunityIcons name="trash-can" size={24} color={AppColors.status.error} />
          <Text style={styles.sectionTitle}>廃棄分析</Text>
        </View>
        
        <View style={styles.wasteStats}>
          <View style={styles.wasteStat}>
            <Text style={styles.wasteStatValue}>{wasteAnalysis.totalWastedItems}</Text>
            <Text style={styles.wasteStatLabel}>廃棄アイテム数</Text>
          </View>
          <View style={styles.wasteStat}>
            <Text style={styles.wasteStatValue}>{Math.round(wasteAnalysis.wasteRate * 100)}%</Text>
            <Text style={styles.wasteStatLabel}>廃棄率</Text>
          </View>
          <View style={styles.wasteStat}>
            <Text style={styles.wasteStatValue}>¥{wasteAnalysis.costOfWaste}</Text>
            <Text style={styles.wasteStatLabel}>廃棄コスト</Text>
          </View>
        </View>

        <View style={styles.wasteByCategory}>
          <Text style={styles.wasteByCategoryTitle}>カテゴリ別廃棄</Text>
          {Object.entries(wasteAnalysis.wasteByCategory).map(([category, count]) => (
            <View key={category} style={styles.wasteCategoryItem}>
              <Text style={styles.wasteCategoryName}>{category}</Text>
              <Text style={styles.wasteCategoryCount}>{count}個</Text>
            </View>
          ))}
        </View>

        <View style={styles.wasteReasons}>
          <Text style={styles.wasteReasonsTitle}>主な廃棄理由</Text>
          {wasteAnalysis.commonWasteReasons.map((reason, index) => (
            <View key={index} style={styles.wasteReasonItem}>
              <MaterialCommunityIcons name="alert-circle-outline" size={16} color={AppColors.status.error} />
              <Text style={styles.wasteReasonText}>{reason}</Text>
            </View>
          ))}
        </View>
      </View>
    );
  };

  const renderCostAnalysis = () => {
    if (!dashboard?.costAnalysis) return null;

    const { costAnalysis } = dashboard;
    
    return (
      <View style={styles.sectionCard}>
        <View style={styles.sectionHeader}>
          <MaterialCommunityIcons name="currency-jpy" size={24} color={AppColors.status.success} />
          <Text style={styles.sectionTitle}>コスト分析</Text>
        </View>
        
        <View style={styles.costStats}>
          <View style={styles.costStat}>
            <Text style={styles.costStatValue}>¥{costAnalysis.totalSpent.toLocaleString()}</Text>
            <Text style={styles.costStatLabel}>総支出</Text>
          </View>
          <View style={styles.costStat}>
            <Text style={styles.costStatValue}>¥{costAnalysis.averageCostPerItem}</Text>
            <Text style={styles.costStatLabel}>平均単価</Text>
          </View>
        </View>

        <View style={styles.costByCategory}>
          <Text style={styles.costByCategoryTitle}>カテゴリ別支出</Text>
          {Object.entries(costAnalysis.costByCategory)
            .sort(([,a], [,b]) => b - a)
            .map(([category, cost]) => (
              <View key={category} style={styles.costCategoryItem}>
                <Text style={styles.costCategoryName}>{category}</Text>
                <Text style={styles.costCategoryAmount}>¥{cost.toLocaleString()}</Text>
              </View>
            ))}
        </View>

        <View style={styles.savingsOpportunities}>
          <Text style={styles.savingsOpportunitiesTitle}>節約の機会</Text>
          {costAnalysis.savingsOpportunities.map((opportunity, index) => (
            <View key={index} style={styles.savingsOpportunityItem}>
              <MaterialCommunityIcons name="lightbulb-outline" size={16} color={AppColors.status.warning} />
              <Text style={styles.savingsOpportunityText}>{opportunity}</Text>
            </View>
          ))}
        </View>
      </View>
    );
  };

  const renderPurchaseFrequencies = () => {
    if (!dashboard?.purchaseFrequencies) return null;

    return (
      <View style={styles.sectionCard}>
        <View style={styles.sectionHeader}>
          <MaterialCommunityIcons name="chart-line" size={24} color={AppColors.status.info} />
          <Text style={styles.sectionTitle}>購入頻度分析</Text>
        </View>
        
        {dashboard.purchaseFrequencies.slice(0, 5).map((freq, index) => (
          <View key={index} style={styles.frequencyItem}>
            <View style={styles.frequencyInfo}>
              <Text style={styles.frequencyName}>{freq.ingredient}</Text>
              <Text style={styles.frequencyDetails}>
                {freq.frequency}日間隔 • 次回: {freq.nextSuggestedPurchase.toLocaleDateString('ja-JP')}
              </Text>
            </View>
            <View style={styles.frequencyBadge}>
              <Text style={styles.frequencyBadgeText}>{freq.averageQuantity}</Text>
            </View>
          </View>
        ))}
      </View>
    );
  };

  const renderShoppingOptimization = () => {
    if (!dashboard?.shoppingOptimization) return null;

    const { shoppingOptimization } = dashboard;
    
    return (
      <View style={styles.sectionCard}>
        <View style={styles.sectionHeader}>
          <MaterialCommunityIcons name="shopping" size={24} color={AppColors.status.primary} />
          <Text style={styles.sectionTitle}>ショッピング最適化</Text>
        </View>
        
        <View style={styles.optimizationSection}>
          <Text style={styles.optimizationSectionTitle}>推奨購入アイテム</Text>
          {shoppingOptimization.suggestedItems.slice(0, 3).map((item, index) => (
            <View key={index} style={styles.optimizationItem}>
              <MaterialCommunityIcons 
                name="circle" 
                size={8} 
                color={item.priority === 'high' ? AppColors.status.error : 
                       item.priority === 'medium' ? AppColors.status.warning : AppColors.status.success} 
              />
              <Text style={styles.optimizationItemName}>{item.name}</Text>
              <Text style={styles.optimizationItemReason}>{item.reason}</Text>
            </View>
          ))}
        </View>

        <View style={styles.optimizationSection}>
          <Text style={styles.optimizationSectionTitle}>まとめ買い推奨</Text>
          {shoppingOptimization.bulkBuyRecommendations.map((item, index) => (
            <View key={index} style={styles.bulkBuyItem}>
              <MaterialCommunityIcons name="package-variant" size={16} color={AppColors.status.info} />
              <Text style={styles.bulkBuyText}>{item}</Text>
            </View>
          ))}
        </View>

        <View style={styles.optimizationSection}>
          <Text style={styles.optimizationSectionTitle}>季節の推奨食材</Text>
          <Text style={styles.seasonalText}>
            {shoppingOptimization.seasonalRecommendations.join('、')}
          </Text>
        </View>
      </View>
    );
  };

  const renderInsights = () => {
    if (!dashboard?.insights) return null;

    return (
      <View style={styles.sectionCard}>
        <View style={styles.sectionHeader}>
          <MaterialCommunityIcons name="brain" size={24} color={AppColors.status.warning} />
          <Text style={styles.sectionTitle}>AIインサイト</Text>
        </View>
        
        {dashboard.insights.map((insight, index) => (
          <View key={index} style={styles.insightItem}>
            <MaterialCommunityIcons name="lightbulb-outline" size={16} color={AppColors.status.warning} />
            <Text style={styles.insightText}>{insight}</Text>
          </View>
        ))}
      </View>
    );
  };

  if (loading) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.header}>
          <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
            <MaterialCommunityIcons name="arrow-left" size={24} color="#fff" />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>分析ダッシュボード</Text>
          <View style={styles.headerRight} />
        </View>
        <View style={styles.loadingContainer}>
          <MaterialCommunityIcons name="loading" size={32} color={AppColors.text.secondary} />
          <Text style={styles.loadingText}>分析データを読み込み中...</Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
          <MaterialCommunityIcons name="arrow-left" size={24} color="#fff" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>分析ダッシュボード</Text>
        <TouchableOpacity style={styles.refreshButton} onPress={loadAnalytics}>
          <MaterialCommunityIcons name="refresh" size={24} color="#fff" />
        </TouchableOpacity>
      </View>

      <ScrollView style={styles.scrollView}>
        <View style={styles.content}>
          {/* 統計カード */}
          <View style={styles.statsContainer}>
            {dashboard?.wasteAnalysis && renderStatCard(
              '廃棄率',
              `${Math.round(dashboard.wasteAnalysis.wasteRate * 100)}%`,
              'trash-can-outline',
              AppColors.status.error,
              `${dashboard.wasteAnalysis.totalWastedItems}個廃棄`
            )}
            {dashboard?.costAnalysis && renderStatCard(
              '総支出',
              `¥${dashboard.costAnalysis.totalSpent.toLocaleString()}`,
              'currency-jpy',
              AppColors.status.success,
              `平均¥${dashboard.costAnalysis.averageCostPerItem}/個`
            )}
            {dashboard?.purchaseFrequencies && renderStatCard(
              '平均購入頻度',
              `${Math.round(dashboard.purchaseFrequencies.reduce((sum, freq) => sum + freq.frequency, 0) / dashboard.purchaseFrequencies.length)}日`,
              'calendar-clock',
              AppColors.status.info,
              '定期的な購入パターン'
            )}
          </View>

          {/* 消費パターン */}
          {dashboard?.consumptionPatterns && (
            <View style={styles.sectionCard}>
              <View style={styles.sectionHeader}>
                <MaterialCommunityIcons name="chart-pie" size={24} color={AppColors.status.primary} />
                <Text style={styles.sectionTitle}>消費パターン</Text>
              </View>
              {dashboard.consumptionPatterns.map(renderConsumptionPattern)}
            </View>
          )}

          {/* 廃棄分析 */}
          {renderWasteAnalysis()}

          {/* コスト分析 */}
          {renderCostAnalysis()}

          {/* 購入頻度分析 */}
          {renderPurchaseFrequencies()}

          {/* ショッピング最適化 */}
          {renderShoppingOptimization()}

          {/* インサイト */}
          {renderInsights()}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: AppColors.background,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 12,
    backgroundColor: AppColors.status.primary,
  },
  headerTitle: {
    fontSize: 18,
    fontFamily: 'NotoSansJP-Bold',
    color: '#fff',
  },
  backButton: {
    padding: 8,
  },
  refreshButton: {
    padding: 8,
  },
  headerRight: {
    width: 40,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    fontSize: 16,
    fontFamily: 'NotoSansJP-Regular',
    color: AppColors.text.secondary,
    marginTop: 8,
  },
  scrollView: {
    flex: 1,
  },
  content: {
    padding: 20,
  },
  statsContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginBottom: 20,
  },
  statCard: {
    width: (width - 60) / 2,
    marginRight: 10,
    marginBottom: 10,
    borderRadius: 12,
    overflow: 'hidden',
  },
  statCardGradient: {
    padding: 16,
  },
  statCardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  statCardTitle: {
    fontSize: 12,
    fontFamily: 'NotoSansJP-Medium',
    color: '#fff',
    marginLeft: 8,
  },
  statCardValue: {
    fontSize: 20,
    fontFamily: 'NotoSansJP-Bold',
    color: '#fff',
    marginBottom: 4,
  },
  statCardSubtitle: {
    fontSize: 10,
    fontFamily: 'NotoSansJP-Regular',
    color: '#fff',
    opacity: 0.8,
  },
  sectionCard: {
    backgroundColor: AppColors.surface,
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
    shadowColor: AppColors.shadow.light,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 3,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
  },
  sectionTitle: {
    fontSize: 16,
    fontFamily: 'NotoSansJP-Bold',
    color: AppColors.text.primary,
    marginLeft: 8,
  },
  patternCard: {
    backgroundColor: AppColors.background,
    borderRadius: 8,
    padding: 12,
    marginBottom: 8,
  },
  patternHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  patternCategory: {
    fontSize: 14,
    fontFamily: 'NotoSansJP-Bold',
    color: AppColors.text.primary,
  },
  patternScore: {
    backgroundColor: AppColors.status.success,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 4,
  },
  patternScoreText: {
    fontSize: 12,
    fontFamily: 'NotoSansJP-Bold',
    color: '#fff',
  },
  patternDetails: {
    marginBottom: 8,
  },
  patternDetail: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 4,
  },
  patternDetailText: {
    fontSize: 12,
    fontFamily: 'NotoSansJP-Regular',
    color: AppColors.text.secondary,
    marginLeft: 6,
  },
  patternProgress: {
    marginTop: 4,
  },
  progressBar: {
    height: 4,
    backgroundColor: AppColors.background,
    borderRadius: 2,
  },
  progressFill: {
    height: 4,
    borderRadius: 2,
  },
  wasteStats: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    marginBottom: 16,
  },
  wasteStat: {
    alignItems: 'center',
  },
  wasteStatValue: {
    fontSize: 20,
    fontFamily: 'NotoSansJP-Bold',
    color: AppColors.status.error,
  },
  wasteStatLabel: {
    fontSize: 10,
    fontFamily: 'NotoSansJP-Regular',
    color: AppColors.text.secondary,
    marginTop: 2,
  },
  wasteByCategory: {
    marginBottom: 16,
  },
  wasteByCategoryTitle: {
    fontSize: 14,
    fontFamily: 'NotoSansJP-Bold',
    color: AppColors.text.primary,
    marginBottom: 8,
  },
  wasteCategoryItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 4,
  },
  wasteCategoryName: {
    fontSize: 12,
    fontFamily: 'NotoSansJP-Regular',
    color: AppColors.text.secondary,
  },
  wasteCategoryCount: {
    fontSize: 12,
    fontFamily: 'NotoSansJP-Bold',
    color: AppColors.status.error,
  },
  wasteReasons: {
    marginTop: 8,
  },
  wasteReasonsTitle: {
    fontSize: 14,
    fontFamily: 'NotoSansJP-Bold',
    color: AppColors.text.primary,
    marginBottom: 8,
  },
  wasteReasonItem: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 4,
  },
  wasteReasonText: {
    fontSize: 12,
    fontFamily: 'NotoSansJP-Regular',
    color: AppColors.text.secondary,
    marginLeft: 6,
  },
  costStats: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    marginBottom: 16,
  },
  costStat: {
    alignItems: 'center',
  },
  costStatValue: {
    fontSize: 18,
    fontFamily: 'NotoSansJP-Bold',
    color: AppColors.status.success,
  },
  costStatLabel: {
    fontSize: 10,
    fontFamily: 'NotoSansJP-Regular',
    color: AppColors.text.secondary,
    marginTop: 2,
  },
  costByCategory: {
    marginBottom: 16,
  },
  costByCategoryTitle: {
    fontSize: 14,
    fontFamily: 'NotoSansJP-Bold',
    color: AppColors.text.primary,
    marginBottom: 8,
  },
  costCategoryItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 4,
  },
  costCategoryName: {
    fontSize: 12,
    fontFamily: 'NotoSansJP-Regular',
    color: AppColors.text.secondary,
  },
  costCategoryAmount: {
    fontSize: 12,
    fontFamily: 'NotoSansJP-Bold',
    color: AppColors.status.success,
  },
  savingsOpportunities: {
    marginTop: 8,
  },
  savingsOpportunitiesTitle: {
    fontSize: 14,
    fontFamily: 'NotoSansJP-Bold',
    color: AppColors.text.primary,
    marginBottom: 8,
  },
  savingsOpportunityItem: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 4,
  },
  savingsOpportunityText: {
    fontSize: 12,
    fontFamily: 'NotoSansJP-Regular',
    color: AppColors.text.secondary,
    marginLeft: 6,
  },
  frequencyItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: AppColors.background,
  },
  frequencyInfo: {
    flex: 1,
  },
  frequencyName: {
    fontSize: 14,
    fontFamily: 'NotoSansJP-Bold',
    color: AppColors.text.primary,
  },
  frequencyDetails: {
    fontSize: 12,
    fontFamily: 'NotoSansJP-Regular',
    color: AppColors.text.secondary,
    marginTop: 2,
  },
  frequencyBadge: {
    backgroundColor: AppColors.status.info,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 4,
  },
  frequencyBadgeText: {
    fontSize: 10,
    fontFamily: 'NotoSansJP-Bold',
    color: '#fff',
  },
  optimizationSection: {
    marginBottom: 16,
  },
  optimizationSectionTitle: {
    fontSize: 14,
    fontFamily: 'NotoSansJP-Bold',
    color: AppColors.text.primary,
    marginBottom: 8,
  },
  optimizationItem: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 6,
  },
  optimizationItemName: {
    fontSize: 12,
    fontFamily: 'NotoSansJP-Medium',
    color: AppColors.text.primary,
    marginLeft: 8,
    flex: 1,
  },
  optimizationItemReason: {
    fontSize: 10,
    fontFamily: 'NotoSansJP-Regular',
    color: AppColors.text.secondary,
  },
  bulkBuyItem: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 4,
  },
  bulkBuyText: {
    fontSize: 12,
    fontFamily: 'NotoSansJP-Regular',
    color: AppColors.text.secondary,
    marginLeft: 6,
  },
  seasonalText: {
    fontSize: 12,
    fontFamily: 'NotoSansJP-Regular',
    color: AppColors.text.secondary,
    lineHeight: 18,
  },
  insightItem: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: 8,
  },
  insightText: {
    fontSize: 13,
    fontFamily: 'NotoSansJP-Regular',
    color: AppColors.text.primary,
    marginLeft: 8,
    flex: 1,
    lineHeight: 18,
  },
});
