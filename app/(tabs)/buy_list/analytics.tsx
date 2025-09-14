import { AppColors } from '@/constants/Colors';
import { analyticsService } from '@/services/analyticsService';
import { AnalyticsData, BudgetData, FrequentItem } from '@/types';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

export default function AnalyticsScreen() {
  const router = useRouter();
  const [analytics, setAnalytics] = useState<AnalyticsData | null>(null);
  const [loading, setLoading] = useState(true);
  const [currentUserId] = useState('user123'); // 実際のアプリでは認証から取得

  useEffect(() => {
    loadAnalytics();
  }, []);

  const loadAnalytics = async () => {
    try {
      setLoading(true);
      const data = await analyticsService.generateAnalytics(currentUserId);
      setAnalytics(data);
    } catch (error) {
      console.error('分析データの読み込みに失敗しました:', error);
    } finally {
      setLoading(false);
    }
  };

  const renderFrequentItems = (items: FrequentItem[]) => {
    if (items.length === 0) return null;

    return (
      <View style={styles.card}>
        <View style={styles.cardHeader}>
          <MaterialCommunityIcons name="chart-line" size={24} color={AppColors.status.success} />
          <Text style={styles.cardTitle}>よく買う商品</Text>
        </View>
        
        <View style={styles.itemsList}>
          {items.slice(0, 5).map((item, index) => (
            <View key={item.name} style={styles.itemRow}>
              <View style={styles.itemRank}>
                <Text style={styles.rankText}>{index + 1}</Text>
              </View>
              <View style={styles.itemInfo}>
                <Text style={styles.itemName}>{item.name}</Text>
                <Text style={styles.itemCategory}>{item.category}</Text>
              </View>
              <View style={styles.itemStats}>
                <Text style={styles.frequencyText}>{item.frequency}回</Text>
                <Text style={styles.intervalText}>平均{item.averageInterval.toFixed(0)}日</Text>
              </View>
            </View>
          ))}
        </View>
      </View>
    );
  };

  const renderBudgetTracking = (budget: BudgetData) => {
    const spentPercentage = (budget.spent / budget.monthly) * 100;
    
    return (
      <View style={styles.card}>
        <View style={styles.cardHeader}>
          <MaterialCommunityIcons name="wallet" size={24} color={AppColors.status.warning} />
          <Text style={styles.cardTitle}>予算管理</Text>
        </View>
        
        <View style={styles.budgetContainer}>
          <View style={styles.budgetOverview}>
            <View style={styles.budgetItem}>
              <Text style={styles.budgetLabel}>今月の支出</Text>
              <Text style={styles.budgetAmount}>¥{budget.spent.toLocaleString()}</Text>
            </View>
            <View style={styles.budgetItem}>
              <Text style={styles.budgetLabel}>予算</Text>
              <Text style={styles.budgetAmount}>¥{budget.monthly.toLocaleString()}</Text>
            </View>
            <View style={styles.budgetItem}>
              <Text style={styles.budgetLabel}>残り</Text>
              <Text style={[styles.budgetAmount, budget.remaining > 0 ? styles.budgetRemaining : styles.budgetOver]}>
                ¥{budget.remaining.toLocaleString()}
              </Text>
            </View>
          </View>
          
          <View style={styles.progressContainer}>
            <View style={styles.progressBar}>
              <View 
                style={[
                  styles.progressFill, 
                  { 
                    width: `${Math.min(spentPercentage, 100)}%`,
                    backgroundColor: spentPercentage > 80 ? AppColors.status.error : AppColors.status.success
                  }
                ]} 
              />
            </View>
            <Text style={styles.progressText}>{spentPercentage.toFixed(1)}% 使用</Text>
          </View>
        </View>
      </View>
    );
  };

  const renderWasteReduction = (waste: AnalyticsData['wasteReduction']) => {
    return (
      <View style={styles.card}>
        <View style={styles.cardHeader}>
          <MaterialCommunityIcons name="recycle" size={24} color={AppColors.category.vegetable} />
          <Text style={styles.cardTitle}>廃棄削減</Text>
        </View>
        
        <View style={styles.wasteContainer}>
          <View style={styles.wasteItem}>
            <Text style={styles.wasteNumber}>{waste.savedItems}</Text>
            <Text style={styles.wasteLabel}>節約したアイテム</Text>
          </View>
          <View style={styles.wasteItem}>
            <Text style={styles.wasteNumber}>¥{waste.savedAmount.toLocaleString()}</Text>
            <Text style={styles.wasteLabel}>節約金額</Text>
          </View>
          <View style={styles.wasteItem}>
            <Text style={[styles.wasteNumber, waste.improvement > 0 ? styles.improvement : styles.decline]}>
              {waste.improvement > 0 ? '+' : ''}{waste.improvement.toFixed(1)}%
            </Text>
            <Text style={styles.wasteLabel}>改善率</Text>
          </View>
        </View>
      </View>
    );
  };

  const renderShoppingFrequency = (frequency: AnalyticsData['shoppingFrequency']) => {
    return (
      <View style={styles.card}>
        <View style={styles.cardHeader}>
          <MaterialCommunityIcons name="calendar-clock" size={24} color={AppColors.category.fish} />
          <Text style={styles.cardTitle}>購買パターン</Text>
        </View>
        
        <View style={styles.frequencyContainer}>
          <View style={styles.frequencyItem}>
            <Text style={styles.frequencyLabel}>平均購入間隔</Text>
            <Text style={styles.frequencyValue}>{frequency.averageDaysBetween.toFixed(0)}日</Text>
          </View>
          <View style={styles.frequencyItem}>
            <Text style={styles.frequencyLabel}>最も多い購入日</Text>
            <Text style={styles.frequencyValue}>{frequency.mostActiveDay}曜日</Text>
          </View>
          <View style={styles.frequencyItem}>
            <Text style={styles.frequencyLabel}>よく購入する時間</Text>
            <Text style={styles.frequencyValue}>{frequency.mostActiveTime}</Text>
          </View>
        </View>
      </View>
    );
  };

  const renderSeasonalPatterns = (patterns: AnalyticsData['seasonalPatterns']) => {
    if (patterns.length === 0) return null;

    return (
      <View style={styles.card}>
        <View style={styles.cardHeader}>
          <MaterialCommunityIcons name="weather-sunny" size={24} color={AppColors.category.grain} />
          <Text style={styles.cardTitle}>季節パターン</Text>
        </View>
        
        <View style={styles.seasonalContainer}>
          {patterns.map((pattern) => (
            <View key={pattern.season} style={styles.seasonItem}>
              <Text style={styles.seasonName}>{pattern.season}</Text>
              <Text style={styles.seasonItems}>{pattern.items.slice(0, 3).join('、')}</Text>
            </View>
          ))}
        </View>
      </View>
    );
  };

  if (loading) {
    return (
      <SafeAreaView style={styles.container}>
        <LinearGradient
          colors={['#E8F5E8', '#D4EDDA']}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.headerGradient}
        >
          <View style={styles.headerContent}>
            <TouchableOpacity 
              onPress={() => router.back()} 
              style={styles.backButton}
              accessible={true}
              accessibilityLabel="戻る"
              accessibilityHint="タップして前の画面に戻ります"
              accessibilityRole="button"
            >
              <MaterialCommunityIcons name="arrow-left" size={24} color={AppColors.status.success} />
            </TouchableOpacity>
            <Text style={styles.headerTitle}>購買分析</Text>
            <View style={styles.headerRight} />
          </View>
        </LinearGradient>

        <View style={styles.loadingContainer}>
          <MaterialCommunityIcons name="loading" size={64} color={AppColors.text.secondary} />
          <Text style={styles.loadingText}>分析データを読み込み中...</Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <LinearGradient
        colors={['#E8F5E8', '#D4EDDA']}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.headerGradient}
      >
        <View style={styles.headerContent}>
          <TouchableOpacity 
            onPress={() => router.back()} 
            style={styles.backButton}
            accessible={true}
            accessibilityLabel="戻る"
            accessibilityHint="タップして前の画面に戻ります"
            accessibilityRole="button"
          >
            <MaterialCommunityIcons name="arrow-left" size={24} color={AppColors.status.success} />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>購買分析</Text>
          <TouchableOpacity
            onPress={loadAnalytics}
            style={styles.refreshButton}
            accessible={true}
            accessibilityLabel="データを更新"
            accessibilityHint="タップして分析データを更新します"
            accessibilityRole="button"
          >
            <MaterialCommunityIcons name="refresh" size={24} color={AppColors.status.success} />
          </TouchableOpacity>
        </View>
      </LinearGradient>

      <ScrollView style={styles.scrollView} contentContainerStyle={styles.scrollContent}>
        <View style={styles.mainContent}>
          {analytics ? (
            <>
              {renderFrequentItems(analytics.frequentItems)}
              {renderBudgetTracking(analytics.budgetTracking)}
              {renderWasteReduction(analytics.wasteReduction)}
              {renderShoppingFrequency(analytics.shoppingFrequency)}
              {renderSeasonalPatterns(analytics.seasonalPatterns)}
            </>
          ) : (
            <View style={styles.emptyContainer}>
              <MaterialCommunityIcons name="chart-line" size={64} color="#B0BEC5" />
              <Text style={styles.emptyTitle}>分析データがありません</Text>
              <Text style={styles.emptyText}>
                購買履歴を追加すると、詳細な分析データが表示されます
              </Text>
            </View>
          )}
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
  headerGradient: {
    paddingTop: 12,
    paddingHorizontal: 20,
    paddingBottom: 12,
    borderBottomLeftRadius: 20,
    borderBottomRightRadius: 20,
  },
  headerContent: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  backButton: {
    padding: 4,
  },
  headerTitle: {
    fontSize: 18,
    color: AppColors.text.primary,
    fontFamily: 'NotoSansJP-Bold',
  },
  refreshButton: {
    padding: 4,
  },
  headerRight: {
    width: 32,
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    paddingBottom: 20,
  },
  mainContent: {
    paddingHorizontal: 20,
    paddingTop: 20,
    gap: 16,
  },
  card: {
    backgroundColor: AppColors.surface,
    borderRadius: 16,
    padding: 16,
    shadowColor: AppColors.shadow.light,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 3,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
    gap: 8,
  },
  cardTitle: {
    fontSize: 18,
    fontFamily: 'NotoSansJP-Bold',
    color: AppColors.text.primary,
  },
  itemsList: {
    gap: 12,
  },
  itemRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 8,
  },
  itemRank: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: AppColors.status.success,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  rankText: {
    color: '#fff',
    fontSize: 12,
    fontFamily: 'NotoSansJP-Bold',
  },
  itemInfo: {
    flex: 1,
  },
  itemName: {
    fontSize: 16,
    fontFamily: 'NotoSansJP-Medium',
    color: AppColors.text.primary,
    marginBottom: 2,
  },
  itemCategory: {
    fontSize: 12,
    fontFamily: 'NotoSansJP-Regular',
    color: AppColors.text.secondary,
  },
  itemStats: {
    alignItems: 'flex-end',
  },
  frequencyText: {
    fontSize: 14,
    fontFamily: 'NotoSansJP-Bold',
    color: AppColors.status.success,
  },
  intervalText: {
    fontSize: 12,
    fontFamily: 'NotoSansJP-Regular',
    color: AppColors.text.secondary,
  },
  budgetContainer: {
    gap: 16,
  },
  budgetOverview: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  budgetItem: {
    alignItems: 'center',
  },
  budgetLabel: {
    fontSize: 12,
    fontFamily: 'NotoSansJP-Regular',
    color: AppColors.text.secondary,
    marginBottom: 4,
  },
  budgetAmount: {
    fontSize: 16,
    fontFamily: 'NotoSansJP-Bold',
    color: AppColors.text.primary,
  },
  budgetRemaining: {
    color: AppColors.status.success,
  },
  budgetOver: {
    color: AppColors.status.error,
  },
  progressContainer: {
    gap: 8,
  },
  progressBar: {
    height: 8,
    backgroundColor: '#E5E7EB',
    borderRadius: 4,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    borderRadius: 4,
  },
  progressText: {
    fontSize: 12,
    fontFamily: 'NotoSansJP-Regular',
    color: AppColors.text.secondary,
    textAlign: 'right',
  },
  wasteContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  wasteItem: {
    alignItems: 'center',
    flex: 1,
  },
  wasteNumber: {
    fontSize: 24,
    fontFamily: 'NotoSansJP-Bold',
    color: AppColors.status.success,
    marginBottom: 4,
  },
  wasteLabel: {
    fontSize: 12,
    fontFamily: 'NotoSansJP-Regular',
    color: AppColors.text.secondary,
    textAlign: 'center',
  },
  improvement: {
    color: AppColors.status.success,
  },
  decline: {
    color: AppColors.status.error,
  },
  frequencyContainer: {
    gap: 12,
  },
  frequencyItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 4,
  },
  frequencyLabel: {
    fontSize: 14,
    fontFamily: 'NotoSansJP-Regular',
    color: AppColors.text.secondary,
  },
  frequencyValue: {
    fontSize: 16,
    fontFamily: 'NotoSansJP-Bold',
    color: AppColors.text.primary,
  },
  seasonalContainer: {
    gap: 12,
  },
  seasonItem: {
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#F0F0F0',
  },
  seasonName: {
    fontSize: 16,
    fontFamily: 'NotoSansJP-Bold',
    color: AppColors.text.primary,
    marginBottom: 4,
  },
  seasonItems: {
    fontSize: 14,
    fontFamily: 'NotoSansJP-Regular',
    color: AppColors.text.secondary,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    color: AppColors.text.secondary,
    fontSize: 16,
    fontFamily: 'NotoSansJP-Regular',
    marginTop: 12,
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 60,
  },
  emptyTitle: {
    fontSize: 18,
    fontFamily: 'NotoSansJP-Bold',
    color: AppColors.text.primary,
    marginTop: 16,
    marginBottom: 8,
  },
  emptyText: {
    fontSize: 14,
    fontFamily: 'NotoSansJP-Regular',
    color: AppColors.text.secondary,
    textAlign: 'center',
    lineHeight: 20,
    paddingHorizontal: 20,
  },
});
