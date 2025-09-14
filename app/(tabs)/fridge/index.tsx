import PremiumFeatureLock from '@/components/ui/PremiumFeatureLock';
import SubscriptionModal from '@/components/ui/SubscriptionModal';
import { AppColors } from '@/constants/Colors';
import { useFridgeData } from '@/hooks/useFirebaseData';
import { notificationService } from '@/services/notificationService';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, Alert, Animated, BackHandler, Image, Platform, RefreshControl, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

export default function FridgeScreen() {
  const router = useRouter();
  const { items: ingredients, loading, error, addItem, deleteItem, refresh } = useFridgeData();
  
  // デバッグ用：データの状態を確認
  console.log('FridgeScreen - 現在の食材データ:', {
    count: ingredients.length,
    items: ingredients,
    loading,
    error
  });
  
  // 画面がフォーカスされた時にデータを再取得
  useFocusEffect(
    useCallback(() => {
      console.log('FridgeScreen - 画面がフォーカスされました。データを再取得します。');
      refresh();
    }, [refresh])
  );

  // 通知システムの初期化（一度だけ実行）
  useFocusEffect(
    useCallback(() => {
      if (!notificationsInitialized) {
        const initializeNotifications = async () => {
          await notificationService.initialize();
          await notificationService.scheduleWeeklyReminder();
          await notificationService.scheduleSeasonalSuggestions();
          setNotificationsInitialized(true);
        };
        
        initializeNotifications();
      }
    }, [notificationsInitialized])
  );

  // 食材データが更新された時に期限通知をスケジュール（デバウンス処理）
  useFocusEffect(
    useCallback(() => {
      if (ingredients.length > 0 && notificationsInitialized) {
        // デバウンス処理：500ms後に実行
        const timeoutId = setTimeout(() => {
          notificationService.scheduleExpiryNotifications(ingredients);
        }, 500);

        return () => clearTimeout(timeoutId);
      }
    }, [ingredients.length, notificationsInitialized])
  );
  
  const [scaleAnim] = useState(new Animated.Value(1));
  const [showSubscriptionModal, setShowSubscriptionModal] = useState(false);
  const [showPremiumLock, setShowPremiumLock] = useState(false);
  const [selectedItems, setSelectedItems] = useState<Set<string>>(new Set());
  const [isSelectionMode, setIsSelectionMode] = useState(false);
  const [notificationsInitialized, setNotificationsInitialized] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  // サブスクリプション状態（実際のアプリでは永続化された状態を使用）
  const isPremium = false; // デモ用：falseに設定

  // プルトゥリフレッシュのハンドラー
  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    try {
      await refresh();
    } finally {
      setRefreshing(false);
    }
  }, [refresh]);

  // 食材の状態を判定する関数
  const getItemStatus = (item: typeof ingredients[0]) => {
    if (!item.expiry) return 'normal';
    
    const now = new Date();
    const expiryDate = new Date(item.expiry);
    const daysUntilExpiry = Math.ceil((expiryDate.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
    
    if (daysUntilExpiry < 0) return 'expired';
    if (daysUntilExpiry === 0) return 'expires_today';
    if (daysUntilExpiry <= 3) return 'expires_soon';
    if (daysUntilExpiry <= 7) return 'expires_week';
    return 'normal';
  };

  // 食材の鮮度を視覚的に表示する関数
  const getFreshnessLevel = (item: typeof ingredients[0]) => {
    const status = getItemStatus(item);
    switch (status) {
      case 'expired': return { level: 0, color: '#F44336', label: '期限切れ' };
      case 'expires_today': return { level: 1, color: '#FF9800', label: '本日期限' };
      case 'expires_soon': return { level: 2, color: '#FFC107', label: '期限近し' };
      case 'expires_week': return { level: 3, color: '#8BC34A', label: '新鮮' };
      default: return { level: 4, color: '#4CAF50', label: 'とても新鮮' };
    }
  };



  const textSecondaryColor = AppColors.text.secondary;

  const categoryColors = {
    '野菜': AppColors.category.vegetable,
    '肉類': AppColors.category.meat,
    '魚介類': AppColors.category.fish,
    '卵・乳製品': AppColors.category.dairy,
    '主食': AppColors.category.grain,
    '調味料': AppColors.category.seasoning,
    'その他': AppColors.category.other,
  };

  const handleDelete = async (id: string) => {
    try {
      await deleteItem(id);
    } catch (error) {
      console.error('食材の削除に失敗しました:', error);
    }
  };

  // 一括削除機能
  const handleBulkDelete = async () => {
    if (selectedItems.size === 0) return;
    
    Alert.alert(
      '一括削除',
      `${selectedItems.size}個の食材を削除しますか？`,
      [
        { text: 'キャンセル', style: 'cancel' },
        {
          text: '削除',
          style: 'destructive',
          onPress: async () => {
            try {
              for (const id of selectedItems) {
                await deleteItem(id);
              }
              setSelectedItems(new Set());
              setIsSelectionMode(false);
            } catch (error) {
              console.error('一括削除に失敗しました:', error);
              Alert.alert('エラー', '一括削除に失敗しました');
            }
          }
        }
      ]
    );
  };

  // アイテムの選択/選択解除
  const toggleItemSelection = (id: string) => {
    const newSelected = new Set(selectedItems);
    if (newSelected.has(id)) {
      newSelected.delete(id);
    } else {
      newSelected.add(id);
    }
    setSelectedItems(newSelected);
  };

  // すべて選択/選択解除
  const toggleSelectAll = () => {
    if (selectedItems.size === ingredients.length) {
      setSelectedItems(new Set());
    } else {
      setSelectedItems(new Set(ingredients.map(item => item.id)));
    }
  };

  // 選択モードの切り替え
  const toggleSelectionMode = () => {
    setIsSelectionMode(!isSelectionMode);
    setSelectedItems(new Set());
  };

  // サブスク関連のハンドラー
  const handleUpgrade = () => {
    setShowSubscriptionModal(true);
  };

  // Androidのバックボタン処理
  useEffect(() => {
    const backAction = () => {
      if (showPremiumLock) {
        setShowPremiumLock(false);
        return true;
      }
      if (showSubscriptionModal) {
        setShowSubscriptionModal(false);
        return true;
      }
      return false;
    };

    const backHandler = BackHandler.addEventListener('hardwareBackPress', backAction);

    return () => backHandler.remove();
  }, [showPremiumLock, showSubscriptionModal]);

  const handleSubscribe = (plan: string) => {
    Alert.alert(
      'サブスクリプション登録完了',
      `${plan === 'monthly' ? '月額' : '年額'}プランに登録しました！`,
      [
        {
          text: 'OK',
          onPress: () => {
            // ここで実際のサブスクリプション処理を行う
            console.log('Subscription completed:', plan);
            setShowPremiumLock(false);
          },
        },
      ]
    );
  };

  const getCategoryIcon = (category: string) => {
    switch (category) {
      case '野菜': return 'food-apple';
      case '肉類': return 'food-steak';
      case '魚介類': return 'fish';
      case '卵・乳製品': return 'food-variant';
      case '主食': return 'rice';
      case '調味料': return 'bottle-tonic';
      default: return 'food';
    }
  };

  const renderItem = ({ item }: { item: typeof ingredients[0] }) => {
    const categoryColor = categoryColors[item.category as keyof typeof categoryColors] || '#607D8B';
    const itemStatus = getItemStatus(item);
    const freshness = getFreshnessLevel(item);
    const isSelected = selectedItems.has(item.id);
    
    // 表示用テキスト生成
    let detailText = '';
    if (['野菜', '主食'].includes(item.category)) {
      // 野菜・主食は単位省略
      if (item.count && Number(item.count) > 1) {
        detailText = `${item.count}個`;
      } else {
        detailText = '';
      }
    } else if (['肉類', '魚介類', '卵・乳製品', '調味料', 'その他'].includes(item.category)) {
      // 肉類・魚介類・卵・乳製品などはg/mlや個数も表示
      if (item.amount && item.unit) {
        detailText = `${item.amount}${item.unit}`;
        if (item.count && Number(item.count) > 1) {
          detailText += ` × ${item.count}`;
        }
      }
    }

    return (
      <View style={[
        styles.itemCard,
        itemStatus === 'expired' && styles.itemCardExpired,
        itemStatus === 'expires_today' && styles.itemCardExpiresToday,
        itemStatus === 'expires_soon' && styles.itemCardExpiresSoon,
        isSelected && styles.itemCardSelected
      ]}>
        {/* 選択モード時のチェックボックス */}
        {isSelectionMode && (
          <TouchableOpacity
            style={styles.checkbox}
            onPress={() => toggleItemSelection(item.id)}
            activeOpacity={0.7}
          >
            <MaterialCommunityIcons
              name={isSelected ? "checkbox-marked" : "checkbox-blank-outline"}
              size={24}
              color={isSelected ? AppColors.status.success : AppColors.text.secondary}
            />
          </TouchableOpacity>
        )}

        {/* 鮮度インジケーター */}
        <View style={[styles.freshnessIndicator, { backgroundColor: freshness.color }]} />

        <TouchableOpacity 
          activeOpacity={0.8} 
          onPress={() => {
            if (isSelectionMode) {
              toggleItemSelection(item.id);
            } else {
              router.push({ pathname: `/fridge/detail/${item.id}` } as any);
            }
          }}
          onLongPress={() => {
            if (!isSelectionMode) {
              setIsSelectionMode(true);
              toggleItemSelection(item.id);
            }
          }}
        >
          <View style={styles.itemContent}>
            <View style={styles.itemLeft}>
              {item.image ? (
                <Image source={{ uri: item.image }} style={styles.itemImage} />
              ) : (
                <View style={[styles.iconContainer, { backgroundColor: categoryColor + '15' }]}> 
                  <MaterialCommunityIcons 
                    name={getCategoryIcon(item.category) as any} 
                    size={20} 
                    color={categoryColor} 
                  />
                </View>
              )}
              <View style={styles.itemInfo}>
                <View style={styles.itemHeader}>
                  <View style={styles.itemNameContainer}>
                    <Text style={[
                      styles.itemName,
                      itemStatus === 'expired' && styles.itemNameExpired
                    ]} numberOfLines={1}>
                      {item.name}
                    </Text>
                    <View style={[styles.categoryChip, { backgroundColor: categoryColor + '15' }]}>
                      <Text style={[styles.categoryText, { color: categoryColor }]}>
                        {item.category}
                      </Text>
                    </View>
                  </View>
                  {detailText ? (
                    <Text style={styles.itemAmount}>{detailText}</Text>
                  ) : <View style={styles.itemAmountPlaceholder} />}
                </View>
                <View style={styles.itemMeta}>
                  {/* 鮮度バー */}
                  <View style={styles.freshnessBar}>
                    <View style={[
                      styles.freshnessBarFill,
                      { 
                        width: `${(freshness.level / 4) * 100}%`,
                        backgroundColor: freshness.color 
                      }
                    ]} />
                  </View>
                  
                  {/* 期限表示 */}
                  {item.expiry && (
                    <View style={styles.expiryContainer}>
                      <MaterialCommunityIcons
                        name={itemStatus === 'expired' ? 'alert-circle' : 
                              itemStatus === 'expires_today' ? 'clock-alert' :
                              itemStatus === 'expires_soon' ? 'clock-outline' : 'clock'}
                        size={14}
                        color={freshness.color}
                      />
                      <Text style={[
                        styles.expiryText, 
                        { color: freshness.color }
                      ]}> 
                        {itemStatus === 'expired' ? '期限切れ' : 
                         itemStatus === 'expires_today' ? '本日期限' :
                         itemStatus === 'expires_soon' ? '期限近し' : item.expiry}
                      </Text>
                    </View>
                  )}
                  
                  {/* 鮮度ラベル */}
                  <Text style={[styles.freshnessLabel, { color: freshness.color }]}>
                    {freshness.label}
                  </Text>
                </View>
              </View>
            </View>
            
            {/* アクションボタン */}
            {!isSelectionMode && (
              <TouchableOpacity
                style={styles.deleteButton}
                onPress={() => handleDelete(item.id)}
                activeOpacity={0.7}
              >
                <MaterialCommunityIcons name="delete-outline" size={20} color={textSecondaryColor} />
              </TouchableOpacity>
            )}
          </View>
        </TouchableOpacity>
      </View>
    );
  };

  // locationごとにグループ化
  const locations = ['冷蔵', '冷凍', 'その他'] as const;
  const grouped = locations.map(loc => ({
    label: loc,
    items: ingredients.filter(i => i.location === loc),
  }));

  const locationMeta = {
    '冷蔵': { color: AppColors.status.info, icon: 'fridge-outline' },
    '冷凍': { color: '#90CAF9', icon: 'snowflake' },
    'その他': { color: AppColors.text.secondary, icon: 'archive-outline' },
  };

  return (
    <SafeAreaView style={styles.container}> 
      {/* ヘッダーグラデーション */}
      <LinearGradient
        colors={AppColors.gradient.header as [string, string]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.headerGradient}
      >
        <View style={styles.headerContent}>
          <View style={styles.headerLeft}>
            <View style={styles.iconContainer}>
              <MaterialCommunityIcons name="fridge" size={24} color={AppColors.secondary} />
            </View>
            <Text style={styles.headerTitle}>冷蔵庫</Text>
          </View>
          <View style={styles.headerRight}>
            <Text style={styles.headerSubtitle}>{ingredients.length}個の食材</Text>
            <TouchableOpacity
              style={styles.selectionButton}
              onPress={toggleSelectionMode}
              activeOpacity={0.8}
            >
              <MaterialCommunityIcons
                name={isSelectionMode ? "close" : "checkbox-multiple-marked"}
                size={20}
                color={AppColors.status.success}
              />
            </TouchableOpacity>
          </View>
        </View>
      </LinearGradient>

      {/* 選択モード時のアクションバー */}
      {isSelectionMode && (
        <View style={styles.actionBar}>
          <View style={styles.actionBarLeft}>
            <TouchableOpacity
              style={styles.actionButton}
              onPress={toggleSelectAll}
              activeOpacity={0.8}
            >
              <MaterialCommunityIcons
                name={selectedItems.size === ingredients.length ? "checkbox-marked" : "checkbox-blank-outline"}
                size={20}
                color={AppColors.status.success}
              />
              <Text style={styles.actionButtonText}>
                {selectedItems.size === ingredients.length ? 'すべて解除' : 'すべて選択'}
              </Text>
            </TouchableOpacity>
          </View>
          <View style={styles.actionBarRight}>
            <Text style={styles.selectedCount}>{selectedItems.size}個選択中</Text>
            {selectedItems.size > 0 && (
              <TouchableOpacity
                style={styles.deleteActionButton}
                onPress={handleBulkDelete}
                activeOpacity={0.8}
              >
                <MaterialCommunityIcons name="delete" size={20} color={AppColors.status.error} />
              </TouchableOpacity>
            )}
          </View>
        </View>
      )}

      <ScrollView 
        style={styles.scrollView} 
        contentContainerStyle={styles.scrollContent}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor="#4A90E2"
            colors={['#4A90E2']}
          />
        }
      >
        <View style={styles.mainContent}>
          {/* ローディング状態 */}
          {loading && (
            <View style={styles.loadingContainer}>
              <ActivityIndicator size="large" color={AppColors.secondary} />
              <Text style={styles.loadingText}>データを読み込み中...</Text>
            </View>
          )}

          {/* エラー状態 */}
          {error && (
            <View style={styles.errorContainer}>
              <MaterialCommunityIcons name="alert-circle" size={32} color={AppColors.status.error} />
              <Text style={styles.errorText}>{error}</Text>
              <TouchableOpacity style={styles.retryButton} onPress={() => window.location.reload()}>
                <Text style={styles.retryButtonText}>再試行</Text>
              </TouchableOpacity>
            </View>
          )}

          {/* AI自動推定ボタン */}
          {!loading && !error && (
            <View style={styles.section}>
              <TouchableOpacity
                style={styles.aiEstimateButton}
                onPress={isPremium ? () => console.log('AI自動推定実行') : () => setShowPremiumLock(true)}
                activeOpacity={0.8}
              >
                <LinearGradient
                  colors={[AppColors.status.success, '#66BB6A']}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 0 }}
                  style={styles.aiEstimateButtonGradient}
                >
                  <MaterialCommunityIcons name="robot" size={24} color="#fff" />
                  <Text style={styles.aiEstimateButtonText}>
                    {isPremium ? 'AI自動推定' : 'AI自動推定（プレミアム）'}
                  </Text>
                </LinearGradient>
              </TouchableOpacity>
            </View>
          )}
          
          {/* 新機能アクセスボタン */}
          {!loading && !error && (
            <View style={styles.section}>
              <View style={styles.featureButtonsRow}>
                <TouchableOpacity 
                  style={styles.featureButton} 
                  onPress={() => router.push('/fridge/ai-recognition')}
                >
                  <LinearGradient
                    colors={[AppColors.status.info, '#42A5F5']}
                    style={styles.featureButtonGradient}
                  >
                    <MaterialCommunityIcons name="camera-plus" size={20} color="#fff" />
                    <Text style={styles.featureButtonText}>AI認識</Text>
                  </LinearGradient>
                </TouchableOpacity>
                
                <TouchableOpacity 
                  style={styles.featureButton} 
                  onPress={() => router.push('/fridge/recipe-suggestions')}
                >
                  <LinearGradient
                    colors={[AppColors.status.success, '#66BB6A']}
                    style={styles.featureButtonGradient}
                  >
                    <MaterialCommunityIcons name="chef-hat" size={20} color="#fff" />
                    <Text style={styles.featureButtonText}>レシピ提案</Text>
                  </LinearGradient>
                </TouchableOpacity>
                
                <TouchableOpacity 
                  style={styles.featureButton} 
                  onPress={() => router.push('/fridge/analytics-dashboard')}
                >
                  <LinearGradient
                    colors={[AppColors.status.warning, '#FFA726']}
                    style={styles.featureButtonGradient}
                  >
                    <MaterialCommunityIcons name="chart-line" size={20} color="#fff" />
                    <Text style={styles.featureButtonText}>分析</Text>
                  </LinearGradient>
                </TouchableOpacity>
              </View>
            </View>
          )}


          {grouped.map(section => (
            <View key={section.label} style={styles.section}>
              {/* セクションタイトル */}
              <View style={styles.sectionHeader}>
                <View style={[styles.locationIcon, { backgroundColor: locationMeta[section.label].color }]}>
                  <MaterialCommunityIcons name={locationMeta[section.label].icon as any} size={20} color="#fff" />
                </View>
                <Text style={[styles.sectionTitle, { color: locationMeta[section.label].color }]}>
                  {section.label}
                </Text>
              </View>
              {/* セクション全体をカード風に */}
              <View style={styles.sectionCard}>
                {section.items.length === 0 ? (
                  <View style={styles.emptyState}>
                    <MaterialCommunityIcons 
                      name={section.label === '冷蔵' ? 'fridge-outline' : 
                            section.label === '冷凍' ? 'snowflake' : 'archive-outline'} 
                      size={48} 
                      color="#B0BEC5" 
                    />
                    <Text style={styles.emptyTitle}>{section.label}に食材がありません</Text>
                    <Text style={styles.emptySubtitle}>
                      {section.label === '冷蔵' ? '野菜や肉類、乳製品などを追加しましょう' :
                       section.label === '冷凍' ? '冷凍食品や保存用の食材を追加しましょう' :
                       '常温保存の食材を追加しましょう'}
                    </Text>
                    <TouchableOpacity
                      style={styles.addEmptyButton}
                      onPress={() => router.push({ pathname: '/fridge/add' })}
                      activeOpacity={0.8}
                    >
                      <MaterialCommunityIcons name="plus" size={16} color="#fff" />
                      <Text style={styles.addEmptyButtonText}>食材を追加</Text>
                    </TouchableOpacity>
                  </View>
                ) : (
                  section.items.map(item => (
                    <View key={item.id} style={styles.itemWrapper}>
                      {renderItem({ item })}
                    </View>
                  ))
                )}
              </View>
            </View>
          ))}
        </View>
      </ScrollView>

      {/* 追加用FAB */}
      <Animated.View style={{ transform: [{ scale: scaleAnim }] }}>
        <TouchableOpacity
          style={styles.fab}
          onPress={() => router.push({ pathname: '/fridge/add' })}
          activeOpacity={0.88}
        >
          <LinearGradient
            colors={AppColors.gradient.secondary as [string, string]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.fabGradient}
          >
            <MaterialCommunityIcons name="plus" size={28} color="#fff" />
          </LinearGradient>
        </TouchableOpacity>
      </Animated.View>



      {/* プレミアム機能ロック */}
      {showPremiumLock && (
        <PremiumFeatureLock
          onUpgrade={handleUpgrade}
          onClose={() => setShowPremiumLock(false)}
          title="AI自動推定機能"
          description="この機能はプレミアムプランでのみ利用できます。AIが食材を自動で認識し、賞味期限を推定します。"
          featureName="AI自動推定"
        />
      )}

      {/* サブスクリプションモーダル */}
      <SubscriptionModal
        visible={showSubscriptionModal}
        onClose={() => setShowSubscriptionModal(false)}
        onSubscribe={handleSubscribe}
        title="AI自動推定機能"
        description="AIが食材を自動で認識し、賞味期限を推定します✨"
        features={[
          'AI献立提案機能（無制限）',
          '冷蔵庫のAI自動推定',
          '無制限の料理履歴',
          '詳細な栄養分析',
          'カスタムレシピ作成',
          '広告なし体験',
        ]}
      />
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
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  headerRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  selectionButton: {
    padding: 8,
    backgroundColor: '#ffffff',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E9ECEF',
  },
  iconContainer: {
    backgroundColor: AppColors.surface,
    borderRadius: 16,
    padding: 8,
    shadowColor: AppColors.shadow.secondary,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 6,
    elevation: 3,
  },
  headerTitle: {
    fontSize: 20,
    color: AppColors.text.primary,
    fontFamily: 'NotoSansJP-Bold',
  },
  headerSubtitle: {
    fontSize: 12,
    color: AppColors.text.secondary,
    fontFamily: 'NotoSansJP-Regular',
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    paddingBottom: 120,
  },
  mainContent: {
    paddingHorizontal: 20,
    paddingTop: 12,
  },
  section: {
    marginBottom: 24,
  },
  aiEstimateButton: {
    borderRadius: 16,
    overflow: 'hidden',
    shadowColor: AppColors.status.success,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 6,
  },
  aiEstimateButtonGradient: {
    paddingVertical: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  aiEstimateButtonText: {
    color: '#fff',
    fontSize: 16,
    fontFamily: 'NotoSansJP-Bold',
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  locationIcon: {
    borderRadius: 16,
    padding: 6,
    marginRight: 8,
  },
  sectionTitle: {
    fontSize: 18,
    fontFamily: 'NotoSansJP-Bold',
  },
  sectionCard: {
    backgroundColor: AppColors.surface,
    borderRadius: 16,
    padding: 12,
    shadowColor: AppColors.shadow.light,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 3,
    minHeight: 80,
  },
  emptyState: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 24,
  },
  emptyText: {
    color: AppColors.text.light,
    fontSize: 15,
    fontFamily: 'NotoSansJP-Regular',
    marginTop: 6,
  },
  itemWrapper: {
    marginBottom: 8,
  },
  itemCard: {
    backgroundColor: AppColors.surface,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#F0F0F0',
    overflow: 'hidden',
  },
  itemCardExpired: {
    backgroundColor: '#FFEBEE',
    borderColor: '#FFCDD2',
  },
  itemContent: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
  },
  itemLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  itemImage: {
    width: 40,
    height: 40,
    borderRadius: 8,
    marginRight: 12,
  },
  itemInfo: {
    flex: 1,
  },
  itemHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 4,
  },
  itemNameContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flex: 1,
  },
  itemName: {
    fontSize: 16,
    color: AppColors.text.primary,
    fontFamily: 'NotoSansJP-Medium',
    flexShrink: 1,
  },
  itemAmount: {
    color: AppColors.text.primary,
    fontSize: 14,
    fontFamily: 'NotoSansJP-Regular',
    marginLeft: 8,
    textAlign: 'right',
    minWidth: 48,
  },
  itemAmountPlaceholder: {
    minWidth: 48,
  },
  itemMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  categoryChip: {
    borderRadius: 8,
    paddingHorizontal: 8,
    paddingVertical: 2,
  },
  categoryText: {
    fontSize: 11,
    fontFamily: 'NotoSansJP-Medium',
  },
  expiryText: {
    fontSize: 12,
    fontFamily: 'NotoSansJP-Regular',
  },
  deleteButton: {
    padding: 4,
  },
  fab: {
    position: 'absolute',
    right: 24,
    bottom: Platform.OS === 'ios' ? 36 : 24,
    borderRadius: 28,
    overflow: 'hidden',
    elevation: 6,
    shadowColor: AppColors.shadow.secondary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
  },
  fabGradient: {
    width: 56,
    height: 56,
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.2)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    backgroundColor: AppColors.surface,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    padding: 24,
    shadowColor: AppColors.shadow.light,
    shadowOffset: { width: 0, height: -2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
  },
  modalTitle: {
    fontSize: 18,
    fontFamily: 'NotoSansJP-Bold',
    marginBottom: 16,
    color: AppColors.text.primary,
  },
  inputContainer: {
    marginBottom: 16,
  },
  inputLabel: {
    fontSize: 14,
    color: AppColors.text.primary,
    fontFamily: 'NotoSansJP-Bold',
    marginBottom: 8,
  },
  textInput: {
    fontSize: 16,
    color: AppColors.text.primary,
    backgroundColor: AppColors.background,
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 12,
    fontFamily: 'NotoSansJP-Regular',
    borderWidth: 1,
    borderColor: '#E0E0E0',
  },
  chipContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  chip: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 20,
    borderWidth: 2,
    backgroundColor: AppColors.surface,
  },
  chipSelected: {
    backgroundColor: AppColors.secondary,
    borderColor: AppColors.secondary,
  },
  chipText: {
    fontSize: 14,
    fontFamily: 'NotoSansJP-Medium',
  },
  imageButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 16,
  },
  imageButtonText: {
    color: AppColors.text.secondary,
    fontSize: 14,
    fontFamily: 'NotoSansJP-Regular',
  },
  imageSelectedText: {
    color: AppColors.status.success,
    fontSize: 13,
    fontFamily: 'NotoSansJP-Regular',
  },
  modalButtons: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 12,
  },
  cancelButton: {
    paddingVertical: 12,
    paddingHorizontal: 24,
    borderRadius: 12,
    backgroundColor: '#F0F0F0',
  },
  cancelButtonText: {
    color: '#333',
    fontFamily: 'NotoSansJP-Bold',
  },
  addButton: {
    borderRadius: 12,
    overflow: 'hidden',
  },
  addButtonGradient: {
    paddingVertical: 12,
    paddingHorizontal: 24,
  },
  addButtonText: {
    color: '#fff',
    fontFamily: 'NotoSansJP-Bold',
  },
  loadingContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 40,
  },
  loadingText: {
    color: AppColors.text.secondary,
    fontSize: 16,
    fontFamily: 'NotoSansJP-Regular',
    marginTop: 12,
  },
  errorContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 40,
  },
  errorText: {
    color: AppColors.status.error,
    fontSize: 16,
    fontFamily: 'NotoSansJP-Regular',
    marginTop: 12,
    marginBottom: 16,
    textAlign: 'center',
  },
  retryButton: {
    backgroundColor: AppColors.secondary,
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 12,
  },
  retryButtonText: {
    color: '#fff',
    fontSize: 16,
    fontFamily: 'NotoSansJP-Bold',
  },
  debugButton: {
    borderRadius: 16,
    overflow: 'hidden',
    shadowColor: AppColors.secondary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 6,
  },
  featureButtonsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 12,
    marginTop: 16,
  },
  featureButton: {
    flex: 1,
    borderRadius: 12,
    overflow: 'hidden',
    shadowColor: AppColors.shadow.light,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
  },
  featureButtonGradient: {
    paddingVertical: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  featureButtonText: {
    color: '#fff',
    fontSize: 12,
    fontFamily: 'NotoSansJP-Bold',
  },
  // 選択モード用のスタイル
  actionBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 12,
    backgroundColor: AppColors.surface,
    borderBottomWidth: 1,
    borderBottomColor: '#E0E0E0',
  },
  actionBarLeft: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  actionBarRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
  },
  actionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  actionButtonText: {
    fontSize: 14,
    fontFamily: 'NotoSansJP-Medium',
    color: AppColors.text.primary,
  },
  selectedCount: {
    fontSize: 14,
    fontFamily: 'NotoSansJP-Regular',
    color: AppColors.text.secondary,
  },
  deleteActionButton: {
    padding: 8,
    backgroundColor: '#FFEBEE',
    borderRadius: 8,
  },
  // アイテム表示の改善
  itemCardExpiresToday: {
    backgroundColor: '#FFF3E0',
    borderColor: '#FFB74D',
    borderWidth: 2,
  },
  itemCardExpiresSoon: {
    backgroundColor: '#FFFDE7',
    borderColor: '#FFD54F',
    borderWidth: 1,
  },
  itemCardSelected: {
    backgroundColor: '#E8F5E8',
    borderColor: AppColors.status.success,
    borderWidth: 2,
  },
  itemNameExpired: {
    textDecorationLine: 'line-through',
    opacity: 0.7,
  },
  checkbox: {
    position: 'absolute',
    top: 8,
    left: 8,
    zIndex: 10,
    backgroundColor: '#fff',
    borderRadius: 20,
    padding: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  freshnessIndicator: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: 4,
    borderTopLeftRadius: 12,
    borderTopRightRadius: 12,
  },
  freshnessBar: {
    height: 4,
    backgroundColor: '#E0E0E0',
    borderRadius: 2,
    marginBottom: 4,
    overflow: 'hidden',
  },
  freshnessBarFill: {
    height: '100%',
    borderRadius: 2,
  },
  expiryContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginBottom: 2,
  },
  freshnessLabel: {
    fontSize: 10,
    fontFamily: 'NotoSansJP-Bold',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  // 空状態の改善
  emptyTitle: {
    fontSize: 16,
    fontFamily: 'NotoSansJP-Bold',
    color: AppColors.text.primary,
    marginTop: 12,
    marginBottom: 4,
  },
  emptySubtitle: {
    fontSize: 14,
    fontFamily: 'NotoSansJP-Regular',
    color: AppColors.text.secondary,
    textAlign: 'center',
    lineHeight: 20,
    marginBottom: 16,
  },
  addEmptyButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: AppColors.status.success,
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 12,
  },
  addEmptyButtonText: {
    color: '#fff',
    fontSize: 14,
    fontFamily: 'NotoSansJP-Bold',
  },
});
