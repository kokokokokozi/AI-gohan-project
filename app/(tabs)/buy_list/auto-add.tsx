import { AppColors } from '@/constants/Colors';
import { useBuyListData } from '@/hooks/useFirebaseData';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Alert, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

// 簡易レシピ候補（後でデータ化可能）
const recipes = [
  {
    id: 'curry',
    name: 'カレー',
    ingredients: [
      { name: 'じゃがいも', category: '野菜', amount: '3個' },
      { name: 'にんじん', category: '野菜', amount: '2本' },
      { name: '玉ねぎ', category: '野菜', amount: '2個' },
      { name: '豚肉', category: '肉類', amount: '300g' },
      { name: 'カレールー', category: '調味料', amount: '1箱' },
    ],
  },
  {
    id: 'miso-soup',
    name: '味噌汁',
    ingredients: [
      { name: '豆腐', category: '卵・乳製品', amount: '1丁' },
      { name: 'わかめ', category: 'その他', amount: '' },
      { name: '味噌', category: '調味料', amount: '' },
      { name: 'だし', category: '調味料', amount: '' },
    ],
  },
  {
    id: 'yakisoba',
    name: '焼きそば',
    ingredients: [
      { name: '焼きそば麺', category: '主食', amount: '3玉' },
      { name: 'キャベツ', category: '野菜', amount: '1/2玉' },
      { name: '豚肉', category: '肉類', amount: '200g' },
      { name: 'ソース', category: '調味料', amount: '' },
    ],
  },
];

export default function BuyListAutoAddScreen() {
  const router = useRouter();
  const { addItem } = useBuyListData();
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const selected = recipes.find(r => r.id === selectedId);

  const handleApply = async () => {
    if (!selected) return;
    try {
      await Promise.all(
        selected.ingredients.map(ing =>
          addItem({
            name: ing.name,
            checked: false,
            category: (ing as any).category || 'その他',
            priority: 'medium',
            amount: (ing as any).amount || '',
            memo: '',
          })
        )
      );
      Alert.alert('追加しました', `${selected.name} の食材を追加しました。`);
      router.back();
    } catch (e) {
      Alert.alert('エラー', '食材の追加に失敗しました');
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <LinearGradient
        colors={['#E8F5E8', '#D4EDDA']}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.headerGradient}
      >
        <View style={styles.headerContent}>
          <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
            <MaterialCommunityIcons name="arrow-left" size={24} color={AppColors.status.success} />
          </TouchableOpacity>
          <View style={styles.headerLeft}>
            <View style={styles.iconContainer}>
              <MaterialCommunityIcons name="silverware-fork-knife" size={20} color={AppColors.status.success} />
            </View>
            <Text style={styles.headerTitle}>献立で食材を自動追加</Text>
          </View>
          <View style={styles.headerRight} />
        </View>
      </LinearGradient>

      <ScrollView style={styles.scrollView} contentContainerStyle={styles.scrollContent}>
        <View style={styles.mainContent}>
          {recipes.map(r => (
            <TouchableOpacity
              key={r.id}
              style={[styles.recipeItem, selectedId === r.id && styles.recipeItemSelected]}
              onPress={() => setSelectedId(r.id)}
              activeOpacity={0.8}
            >
              <Text style={[styles.recipeName, selectedId === r.id && styles.recipeNameSelected]}>{r.name}</Text>
              <View style={styles.recipeIngredients}>
                {r.ingredients.map((i, idx) => (
                  <Text key={idx} style={styles.ingredientText}>・{i.name}{i.amount ? `（${i.amount}）` : ''}</Text>
                ))}
              </View>
            </TouchableOpacity>
          ))}
        </View>
      </ScrollView>

      <View style={styles.bottomContainer}>
        <TouchableOpacity
          style={[styles.applyButton, !selected && styles.applyButtonDisabled]}
          onPress={handleApply}
          disabled={!selected}
          activeOpacity={0.88}
        >
          <LinearGradient
            colors={selected ? [AppColors.status.success, '#66BB6A'] : ['#B0BEC5', '#CFD8DC']}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0 }}
            style={styles.applyButtonGradient}
          >
            <MaterialCommunityIcons name="check" size={20} color="#fff" />
            <Text style={styles.applyButtonText}>この献立の食材を追加</Text>
          </LinearGradient>
        </TouchableOpacity>
      </View>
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
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  headerRight: {
    width: 32,
  },
  iconContainer: {
    backgroundColor: AppColors.surface,
    borderRadius: 16,
    padding: 8,
  },
  headerTitle: {
    fontSize: 18,
    color: AppColors.text.primary,
    fontFamily: 'NotoSansJP-Bold',
  },
  scrollView: { flex: 1 },
  scrollContent: { paddingBottom: 120 },
  mainContent: { paddingHorizontal: 20, paddingTop: 12, gap: 12 },
  recipeItem: {
    backgroundColor: AppColors.surface,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#F0F0F0',
    padding: 12,
  },
  recipeItemSelected: {
    borderColor: AppColors.status.success,
  },
  recipeName: {
    fontSize: 16,
    color: AppColors.text.primary,
    fontFamily: 'NotoSansJP-Bold',
    marginBottom: 6,
  },
  recipeNameSelected: {
    color: AppColors.status.success,
  },
  recipeIngredients: { gap: 2 },
  ingredientText: {
    fontSize: 13,
    color: AppColors.text.secondary,
    fontFamily: 'NotoSansJP-Regular',
  },
  bottomContainer: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    paddingHorizontal: 20,
    paddingVertical: 16,
    backgroundColor: AppColors.surface,
    borderTopWidth: 1,
    borderTopColor: '#F0F0F0',
  },
  applyButton: {
    borderRadius: 16,
    overflow: 'hidden',
    shadowColor: AppColors.status.success,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 6,
  },
  applyButtonDisabled: {
    shadowOpacity: 0.1,
    elevation: 2,
  },
  applyButtonGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 14,
  },
  applyButtonText: {
    fontSize: 16,
    color: '#fff',
    fontFamily: 'NotoSansJP-Bold',
  },
});

