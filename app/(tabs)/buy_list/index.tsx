import NetworkStatusBar from '@/components/NetworkStatusBar';
import { AppColors } from '@/constants/Colors';
import { useBuyListData } from '@/hooks/useFirebaseData';
import { BuyListItem } from '@/types';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useFocusEffect } from '@react-navigation/native';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import { useCallback, useMemo, useState } from 'react';
import { ActivityIndicator, Alert, Animated, Modal, TextInput as RNTextInput, ScrollView, Share, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

export default function BuyListScreen() {
  const router = useRouter();
  const { items, loading, error, addItem, updateItem, deleteItem, toggleCheck, clearAllMemos, clearAllItems, refresh } = useBuyListData();
  const [scaleAnim] = useState(new Animated.Value(1));
  const [sortBy, setSortBy] = useState<'category' | 'priority' | 'alphabetical' | 'created'>('category');
  const [showSortModal, setShowSortModal] = useState(false);

  // テーマカラーの取得
  const textSecondaryColor = AppColors.text.secondary;

  // ソートオプション
  const sortOptions = [
    { key: 'category', label: 'カテゴリ順', icon: 'format-list-bulleted-type' },
    { key: 'priority', label: '優先度順', icon: 'flag' },
    { key: 'alphabetical', label: '名前順', icon: 'sort-alphabetical-ascending' },
    { key: 'created', label: '追加順', icon: 'clock-outline' },
  ];

  const categoryColors = {
    '野菜': AppColors.category.vegetable,
    '肉類': AppColors.category.meat,
    '魚介類': AppColors.category.fish,
    '卵・乳製品': AppColors.category.dairy,
    '調味料': AppColors.category.seasoning,
    '主食': AppColors.category.grain,
    'その他': AppColors.category.other,
  };

  const priorityColors = {
    'high': AppColors.status.error,
    'medium': AppColors.status.warning,
    'low': AppColors.status.success,
  };

  // ソート機能
  const sortedItems = useMemo(() => {
    const sorted = [...items];
    
    switch (sortBy) {
      case 'priority':
        const priorityOrder = { 'high': 0, 'medium': 1, 'low': 2 };
        return sorted.sort((a, b) => {
          const aPriority = priorityOrder[a.priority || 'medium'];
          const bPriority = priorityOrder[b.priority || 'medium'];
          return aPriority - bPriority;
        });
      
      case 'alphabetical':
        return sorted.sort((a, b) => a.name.localeCompare(b.name, 'ja'));
      
      case 'created':
        return sorted.sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
      
      case 'category':
      default:
        const categoryOrder = ['野菜', '肉類', '魚介類', '卵・乳製品', '主食', '調味料', 'その他'];
        return sorted.sort((a, b) => {
          const aIndex = categoryOrder.indexOf(a.category || 'その他');
          const bIndex = categoryOrder.indexOf(b.category || 'その他');
          return aIndex - bIndex;
        });
    }
  }, [items, sortBy]);



  const handleAdd = async () => {
    Animated.sequence([
      Animated.timing(scaleAnim, {
        toValue: 0.95,
        duration: 100,
        useNativeDriver: true,
      }),
      Animated.timing(scaleAnim, {
        toValue: 1,
        duration: 100,
        useNativeDriver: true,
      }),
    ]).start();

    // 先にダミーのアイテムを作らず、編集画面へ遷移して保存時に作成する
    router.push({ pathname: `/buy_list/edit` } as any);
  };

  // 画面復帰時に最新データを取得（編集画面から戻った直後に反映）
  useFocusEffect(
    useCallback(() => {
      refresh();
    }, [refresh])
  );

  const handleDelete = async (id: string) => {
    try {
      await deleteItem(id);
    } catch (error) {
      console.error('アイテムの削除に失敗しました:', error);
    }
  };



  const getPriorityIcon = (priority: string) => {
    switch (priority) {
      case 'high': return 'flag';
      case 'medium': return 'flag-outline';
      case 'low': return 'flag-variant-outline';
      default: return 'flag-outline';
    }
  };

  const handleShare = async () => {
    try {
      const groupedText = grouped
        .filter(section => section.items.length > 0)
        .map(section => {
          const lines = section.items.map(i => `- ${i.checked ? '✅' : '⬜️'} ${i.name}${i.amount ? `（${i.amount}）` : ''}${i.memo ? ` • ${i.memo}` : ''}`);
          return `[${section.label}]\n${lines.join('\n')}`;
        })
        .join('\n\n');

      const message = groupedText || '買い物リストは空です。';
      await Share.share({ message });
    } catch (e) {
      Alert.alert('共有に失敗しました');
    }
  };

  const renderItem = ({ item }: { item: BuyListItem }) => {
    const categoryColor = categoryColors[item.category as keyof typeof categoryColors] || '#607D8B';
    const priorityColor = priorityColors[item.priority as keyof typeof priorityColors] || '#F39C12';

    return (
      <View style={styles.itemCard}>
        <TouchableOpacity
          style={styles.itemContent}
          onPress={() => toggleCheck(item.id)}
          activeOpacity={0.7}
          accessible={true}
          accessibilityLabel={`${item.name}、${item.category}、${item.checked ? 'チェック済み' : '未チェック'}`}
          accessibilityHint="タップしてチェック状態を切り替え"
          accessibilityRole="checkbox"
          accessibilityState={{ checked: item.checked }}
        >
          <View style={styles.itemLeft}>
            <View style={styles.checkboxContainer}>
              <MaterialCommunityIcons
                name={item.checked ? 'check-circle' : 'circle-outline'}
                size={24}
                color={item.checked ? AppColors.status.success : textSecondaryColor}
              />
            </View>
            <View style={styles.itemInfo}>
              <View style={styles.itemHeader}>
                <View style={styles.itemNameContainer}>
                  <Text style={[
                    styles.itemName,
                    item.checked && styles.itemChecked
                  ]} numberOfLines={1}>
                    {item.name}
                  </Text>
                  <View style={[styles.categoryChip, { backgroundColor: categoryColor + '15' }]}>
                    <Text style={[styles.categoryText, { color: categoryColor }]}>
                      {item.category}
                    </Text>
                  </View>
                  <View style={styles.priorityContainer}>
                    <MaterialCommunityIcons
                      name={getPriorityIcon(item.priority || 'medium')}
                      size={16}
                      color={priorityColor}
                    />
                  </View>
                </View>
                {item.amount ? (
                  <Text style={styles.itemAmount}>{item.amount}</Text>
                ) : <View style={styles.itemAmountPlaceholder} />}
              </View>

              {/* メモ欄 */}
              <RNTextInput
                value={item.memo}
                onChangeText={text => updateItem(item.id, { memo: text })}
                placeholder="メモ"
                style={styles.memoInput}
                placeholderTextColor="#B0BEC5"
              />
            </View>
          </View>
          <TouchableOpacity
            style={styles.deleteButton}
            onPress={() => handleDelete(item.id)}
            activeOpacity={0.7}
            accessible={true}
            accessibilityLabel={`${item.name}を削除`}
            accessibilityHint="タップしてこのアイテムを削除します"
            accessibilityRole="button"
          >
            <MaterialCommunityIcons name="delete-outline" size={20} color={textSecondaryColor} />
          </TouchableOpacity>
        </TouchableOpacity>
      </View>
    );
  };

  const checkedCount = items.filter(item => item.checked).length;
  const totalCount = items.length;

  // カテゴリごとにグループ化（ソート機能に応じて変更）
  const categories = ['野菜', '肉類', '魚介類', '卵・乳製品', '主食', '調味料', 'その他'] as const;
  
  const grouped = useMemo(() => {
    if (sortBy === 'category') {
      return categories.map(cat => ({
        label: cat,
        items: sortedItems.filter(i => i.category === cat),
      }));
    } else {
      // カテゴリ以外のソートの場合は、すべてのアイテムを1つのグループとして表示
      return [{
        label: 'すべて',
        items: sortedItems,
      }];
    }
  }, [sortedItems, sortBy]);

  const categoryMeta = {
    '野菜': { color: AppColors.category.vegetable, icon: 'food-apple' },
    '肉類': { color: AppColors.category.meat, icon: 'food-steak' },
    '魚介類': { color: AppColors.category.fish, icon: 'fish' },
    '卵・乳製品': { color: AppColors.category.dairy, icon: 'food-variant' },
    '主食': { color: AppColors.category.grain, icon: 'rice' },
    '調味料': { color: AppColors.category.seasoning, icon: 'bottle-tonic' },
    'その他': { color: AppColors.category.other, icon: 'food' },
  };

  // メモ一括削除の確認
  const showClearConfirm = () => {
    Alert.alert(
      'リストをすべて削除しますか？',
      undefined,
      [
        { text: 'キャンセル', style: 'cancel' },
        { text: 'OK', style: 'destructive', onPress: () => clearAllItems() },
      ]
    );
  };

  return (
    <SafeAreaView style={styles.container}>
      <NetworkStatusBar />
      {/* ヘッダーグラデーション */}
      <LinearGradient
        colors={['#E8F5E8', '#D4EDDA']}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.headerGradient}
      >
        <View style={styles.headerContent}>
          <View style={styles.headerLeft}>
            <View style={styles.iconContainer}>
              <MaterialCommunityIcons name="shopping" size={24} color={AppColors.status.success} />
            </View>
            <Text style={styles.headerTitle}>買い物リスト</Text>
          </View>
          <View style={styles.headerRight}>
            <Text style={styles.headerSubtitle}>{checkedCount}/{totalCount} 完了</Text>
            <View style={styles.buttonRow}>
              <TouchableOpacity 
                style={styles.sortButton} 
                onPress={() => setShowSortModal(true)} 
                activeOpacity={0.8}
                accessible={true}
                accessibilityLabel="並び順を変更"
                accessibilityHint="タップしてリストの並び順を変更できます"
                accessibilityRole="button"
              >
                <MaterialCommunityIcons name="sort" size={18} color={AppColors.status.success} />
              </TouchableOpacity>
              <TouchableOpacity 
                style={styles.familyButton} 
                onPress={() => router.push('/buy_list/family-sharing' as any)} 
                activeOpacity={0.8}
                accessible={true}
                accessibilityLabel="家族共有"
                accessibilityHint="タップして家族共有機能を開きます"
                accessibilityRole="button"
              >
                <MaterialCommunityIcons name="account-group" size={18} color={AppColors.status.success} />
              </TouchableOpacity>
              <TouchableOpacity 
                style={styles.analyticsButton} 
                onPress={() => router.push('/buy_list/analytics' as any)} 
                activeOpacity={0.8}
                accessible={true}
                accessibilityLabel="購買分析"
                accessibilityHint="タップして購買履歴の分析を表示します"
                accessibilityRole="button"
              >
                <MaterialCommunityIcons name="chart-line" size={18} color={AppColors.status.success} />
              </TouchableOpacity>
              <TouchableOpacity 
                style={styles.shareButton} 
                onPress={handleShare} 
                activeOpacity={0.8}
                accessible={true}
                accessibilityLabel="買い物リストを共有"
                accessibilityHint="タップして買い物リストを他のアプリで共有できます"
                accessibilityRole="button"
              >
                <MaterialCommunityIcons name="share-variant" size={18} color={AppColors.status.success} />
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </LinearGradient>

      <ScrollView style={styles.scrollView} contentContainerStyle={styles.scrollContent}>
        <View style={styles.mainContent}>
          {/* ローディング状態 */}
          {loading && (
            <View style={styles.loadingContainer}>
              <ActivityIndicator size="large" color={AppColors.status.success} />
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

          {/* データ表示 */}
          {!loading && !error && grouped.map(section => (
            <View key={section.label} style={styles.section}>
              {/* セクションタイトル */}
              <View style={styles.sectionHeader}>
                <View style={[styles.categoryIcon, { backgroundColor: categoryMeta[section.label].color }]}>
                  <MaterialCommunityIcons name={categoryMeta[section.label].icon as any} size={20} color="#fff" />
                </View>
                <Text style={[styles.sectionTitle, { color: categoryMeta[section.label].color }]}>
                  {section.label}
                </Text>
              </View>
              {/* セクション全体をカード風に */}
              <View style={styles.sectionCard}>
                {section.items.length === 0 ? (
                  <View style={styles.emptyState}>
                    <MaterialCommunityIcons name="emoticon-sad-outline" size={32} color="#B0BEC5" />
                    <Text style={styles.emptyText}>買うものがありません</Text>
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
      
      {/* 画面下部に固定のボタン */}
      <View style={styles.bottomContainer}>
        <View style={styles.buttonContainer}>
          <View style={styles.buttonRow}>
            <Animated.View style={{ flex: 1, transform: [{ scale: scaleAnim }] }}>
              <TouchableOpacity 
                style={styles.addButton}
                onPress={handleAdd}
                activeOpacity={0.88}
                accessible={true}
                accessibilityLabel="食材を追加"
                accessibilityHint="タップして新しい食材を買い物リストに追加します"
                accessibilityRole="button"
              >
                <LinearGradient
                  colors={[AppColors.status.success, '#66BB6A']}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 0 }}
                  style={styles.addButtonGradient}
                >
                  <MaterialCommunityIcons name="plus" size={20} color="#fff" />
                  <Text style={styles.addButtonText}>食材を追加</Text>
                </LinearGradient>
              </TouchableOpacity>
            </Animated.View>

            <View style={{ flex: 1 }}>
            <TouchableOpacity
              style={styles.autoAddButton}
              onPress={() => router.push('/buy_list/auto-add' as any)}
              activeOpacity={0.88}
              accessible={true}
              accessibilityLabel="献立で食材を自動追加"
              accessibilityHint="タップして献立から食材を自動で買い物リストに追加します"
              accessibilityRole="button"
            >
                <LinearGradient
                  colors={["#4C6EF5", "#5C7CFA"]}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 0 }}
                  style={styles.autoAddButtonGradient}
                >
                  <MaterialCommunityIcons name="silverware-fork-knife" size={20} color="#fff" />
                  <Text style={styles.autoAddButtonText}>献立で食材を{'\n'}自動追加</Text>
                </LinearGradient>
              </TouchableOpacity>
            </View>
          </View>

          <View style={styles.buttonRow}>
            <View style={{ flex: 1 }}>
              <TouchableOpacity
                style={styles.barcodeButton}
                onPress={() => router.push('/buy_list/barcode-scanner' as any)}
                activeOpacity={0.88}
                accessible={true}
                accessibilityLabel="バーコードスキャン"
                accessibilityHint="タップしてバーコードをスキャンして食材を追加します"
                accessibilityRole="button"
              >
                <LinearGradient
                  colors={["#FF6B35", "#FF8E53"]}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 0 }}
                  style={styles.barcodeButtonGradient}
                >
                  <MaterialCommunityIcons name="barcode-scan" size={20} color="#fff" />
                  <Text style={styles.barcodeButtonText}>バーコード{'\n'}スキャン</Text>
                </LinearGradient>
              </TouchableOpacity>
            </View>

            <View style={{ flex: 1 }}>
              <TouchableOpacity
                style={styles.clearButton}
                onPress={showClearConfirm}
                activeOpacity={0.85}
                accessible={true}
                accessibilityLabel="メモを消す"
                accessibilityHint="タップして買い物リストをすべて削除します"
                accessibilityRole="button"
              >
                <MaterialCommunityIcons name="notebook-remove-outline" size={20} color={AppColors.text.secondary} />
                <Text style={styles.clearButtonText}>メモを消す</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </View>

      {/* ソートモーダル */}
      <Modal
        visible={showSortModal}
        transparent={true}
        animationType="fade"
        onRequestClose={() => setShowSortModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>並び順を選択</Text>
              <TouchableOpacity 
                onPress={() => setShowSortModal(false)}
                style={styles.modalCloseButton}
                accessible={true}
                accessibilityLabel="閉じる"
                accessibilityHint="タップしてモーダルを閉じます"
                accessibilityRole="button"
              >
                <MaterialCommunityIcons name="close" size={24} color={AppColors.text.secondary} />
              </TouchableOpacity>
            </View>
            
            <View style={styles.sortOptions}>
              {sortOptions.map((option) => (
                <TouchableOpacity
                  key={option.key}
                  style={[
                    styles.sortOption,
                    sortBy === option.key && styles.sortOptionSelected
                  ]}
                  onPress={() => {
                    setSortBy(option.key as any);
                    setShowSortModal(false);
                  }}
                  activeOpacity={0.7}
                  accessible={true}
                  accessibilityLabel={`${option.label}${sortBy === option.key ? '、選択中' : ''}`}
                  accessibilityHint="タップしてこの並び順を選択します"
                  accessibilityRole="button"
                  accessibilityState={{ selected: sortBy === option.key }}
                >
                  <MaterialCommunityIcons
                    name={option.icon as any}
                    size={20}
                    color={sortBy === option.key ? AppColors.status.success : AppColors.text.secondary}
                  />
                  <Text style={[
                    styles.sortOptionText,
                    sortBy === option.key && styles.sortOptionTextSelected
                  ]}>
                    {option.label}
                  </Text>
                  {sortBy === option.key && (
                    <MaterialCommunityIcons
                      name="check"
                      size={20}
                      color={AppColors.status.success}
                    />
                  )}
                </TouchableOpacity>
              ))}
            </View>
          </View>
        </View>
      </Modal>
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
    flex: 1,
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flexShrink: 1,
  },
  headerRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flexShrink: 1,
  },
  buttonRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  iconContainer: {
    backgroundColor: AppColors.surface,
    borderRadius: 16,
    padding: 8,
    shadowColor: AppColors.status.success,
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
  sortButton: {
    padding: 6,
    backgroundColor: '#ffffff',
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#E9ECEF',
    minWidth: 32,
    alignItems: 'center',
    justifyContent: 'center',
  },
  familyButton: {
    padding: 6,
    backgroundColor: '#ffffff',
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#E9ECEF',
    minWidth: 32,
    alignItems: 'center',
    justifyContent: 'center',
  },
  analyticsButton: {
    padding: 6,
    backgroundColor: '#ffffff',
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#E9ECEF',
    minWidth: 32,
    alignItems: 'center',
    justifyContent: 'center',
  },
  shareButton: {
    padding: 6,
    backgroundColor: '#ffffff',
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#E9ECEF',
    minWidth: 32,
    alignItems: 'center',
    justifyContent: 'center',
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
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  categoryIcon: {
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
  checkboxContainer: {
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
  itemChecked: {
    textDecorationLine: 'line-through',
    color: AppColors.text.light,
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
    marginBottom: 4,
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
  priorityContainer: {
    marginLeft: 4,
    alignItems: 'center',
    justifyContent: 'center',
  },
  memoInput: {
    fontSize: 13,
    color: AppColors.text.secondary,
    backgroundColor: AppColors.background,
    borderRadius: 8,
    paddingHorizontal: 8,
    paddingVertical: 1,
    height: 40,
    fontFamily: 'NotoSansJP-Regular',
  },
  deleteButton: {
    padding: 8,
    marginLeft: 8,
  },
  bottomContainer: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    padding: 20,
    backgroundColor: 'rgba(255,255,255,0.95)',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -4 },
    shadowOpacity: 0.1,
    shadowRadius: 12,
    elevation: 8,
  },
  buttonContainer: {
    gap: 12,
  },
  buttonRow: {
    flexDirection: 'row',
    gap: 12,
  },
  addButton: {
    flex: 1,
    height: 64,
    borderRadius: 16,
    overflow: 'hidden',
    shadowColor: '#4CAF50',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.25,
    shadowRadius: 12,
    elevation: 6,
  },
  addButtonGradient: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 16,
    paddingHorizontal: 16,
    gap: 6,
  },
  addButtonText: {
    color: '#fff',
    fontSize: 13,
    fontFamily: 'NotoSansJP-Bold',
    letterSpacing: 0.2,
    textAlign: 'center',
    lineHeight: 16,
  },
  autoAddButton: {
    height: 64,
    borderRadius: 16,
    overflow: 'hidden',
    shadowColor: '#4C6EF5',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.25,
    shadowRadius: 12,
    elevation: 6,
  },
  autoAddButtonGradient: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 16,
    paddingHorizontal: 12,
    gap: 6,
    borderRadius: 16,
  },
  autoAddButtonText: {
    color: '#fff',
    fontSize: 11,
    fontFamily: 'NotoSansJP-Bold',
    letterSpacing: 0.1,
    textAlign: 'center',
    lineHeight: 13,
    flexShrink: 1,
  },
  barcodeButton: {
    height: 64,
    borderRadius: 16,
    overflow: 'hidden',
    shadowColor: '#FF6B35',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.25,
    shadowRadius: 12,
    elevation: 6,
  },
  barcodeButtonGradient: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 16,
    paddingHorizontal: 12,
    gap: 6,
    borderRadius: 16,
  },
  barcodeButtonText: {
    color: '#fff',
    fontSize: 11,
    fontFamily: 'NotoSansJP-Bold',
    letterSpacing: 0.1,
    textAlign: 'center',
    lineHeight: 13,
    flexShrink: 1,
  },
  clearButton: {
    flex: 1,
    height: 64,
    backgroundColor: AppColors.background,
    borderRadius: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 16,
    paddingHorizontal: 16,
    gap: 6,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.06,
    shadowRadius: 10,
    elevation: 2,
  },
  clearButtonText: {
    color: AppColors.text.secondary,
    fontSize: 13,
    fontFamily: 'NotoSansJP-Bold',
    letterSpacing: 0.2,
    textAlign: 'center',
    lineHeight: 16,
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
    backgroundColor: AppColors.status.success,
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 12,
  },
  retryButtonText: {
    color: '#fff',
    fontSize: 16,
    fontFamily: 'NotoSansJP-Bold',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 20,
  },
  modalContent: {
    backgroundColor: AppColors.surface,
    borderRadius: 20,
    padding: 20,
    width: '100%',
    maxWidth: 400,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.25,
    shadowRadius: 20,
    elevation: 10,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 20,
  },
  modalTitle: {
    fontSize: 18,
    fontFamily: 'NotoSansJP-Bold',
    color: AppColors.text.primary,
  },
  modalCloseButton: {
    padding: 4,
  },
  sortOptions: {
    gap: 8,
  },
  sortOption: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 16,
    paddingHorizontal: 16,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    backgroundColor: AppColors.background,
  },
  sortOptionSelected: {
    borderColor: AppColors.status.success,
    backgroundColor: '#F0F9F0',
  },
  sortOptionText: {
    flex: 1,
    fontSize: 16,
    fontFamily: 'NotoSansJP-Medium',
    color: AppColors.text.primary,
    marginLeft: 12,
  },
  sortOptionTextSelected: {
    color: AppColors.status.success,
    fontFamily: 'NotoSansJP-Bold',
  },
}); 