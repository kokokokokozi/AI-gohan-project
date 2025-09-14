import { AppColors } from '@/constants/Colors';
import { useFridgeData } from '@/hooks/useFirebaseData';
import { RecipeSuggestion, recipeSuggestionService } from '@/services/recipeSuggestionService';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { Alert, Dimensions, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

const { width } = Dimensions.get('window');

export default function RecipeSuggestionsScreen() {
  const router = useRouter();
  const { items: ingredients } = useFridgeData();
  const [suggestions, setSuggestions] = useState<RecipeSuggestion[]>([]);
  const [expiringSuggestions, setExpiringSuggestions] = useState<RecipeSuggestion[]>([]);
  const [balancedSuggestions, setBalancedSuggestions] = useState<RecipeSuggestion[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'all' | 'expiring' | 'balanced'>('all');

  useEffect(() => {
    loadRecipeSuggestions();
  }, [ingredients]);

  const loadRecipeSuggestions = async () => {
    setLoading(true);
    try {
      const [allSuggestions, expiring, balanced] = await Promise.all([
        recipeSuggestionService.suggestRecipes(ingredients, 10),
        recipeSuggestionService.suggestRecipesForExpiringIngredients(ingredients),
        recipeSuggestionService.suggestBalancedRecipes(ingredients, 600)
      ]);

      setSuggestions(allSuggestions);
      setExpiringSuggestions(expiring);
      setBalancedSuggestions(balanced);
    } catch (error) {
      console.error('レシピ提案読み込みエラー:', error);
      Alert.alert('エラー', 'レシピの読み込みに失敗しました');
    } finally {
      setLoading(false);
    }
  };

  const getCurrentSuggestions = () => {
    switch (activeTab) {
      case 'expiring':
        return expiringSuggestions;
      case 'balanced':
        return balancedSuggestions;
      default:
        return suggestions;
    }
  };

  const getTabTitle = () => {
    switch (activeTab) {
      case 'expiring':
        return '期限切れ優先';
      case 'balanced':
        return '栄養バランス';
      default:
        return 'おすすめレシピ';
    }
  };

  const getMatchScoreColor = (score: number) => {
    if (score >= 80) return AppColors.status.success;
    if (score >= 60) return AppColors.status.warning;
    return AppColors.status.error;
  };

  const getDifficultyColor = (difficulty: string) => {
    switch (difficulty) {
      case 'easy':
        return AppColors.status.success;
      case 'medium':
        return AppColors.status.warning;
      case 'hard':
        return AppColors.status.error;
      default:
        return AppColors.text.secondary;
    }
  };

  const getDifficultyText = (difficulty: string) => {
    switch (difficulty) {
      case 'easy':
        return '簡単';
      case 'medium':
        return '普通';
      case 'hard':
        return '難しい';
      default:
        return '不明';
    }
  };

  const renderRecipeCard = (suggestion: RecipeSuggestion) => (
    <View key={suggestion.recipe.id} style={styles.recipeCard}>
      <View style={styles.recipeHeader}>
        <View style={styles.recipeInfo}>
          <Text style={styles.recipeName}>{suggestion.recipe.name}</Text>
          <Text style={styles.recipeDescription}>{suggestion.recipe.description}</Text>
          <View style={styles.recipeMeta}>
            <View style={styles.metaItem}>
              <MaterialCommunityIcons name="clock-outline" size={16} color={AppColors.text.secondary} />
              <Text style={styles.metaText}>{suggestion.recipe.cookingTime}分</Text>
            </View>
            <View style={styles.metaItem}>
              <MaterialCommunityIcons name="account-group" size={16} color={AppColors.text.secondary} />
              <Text style={styles.metaText}>{suggestion.recipe.servings}人分</Text>
            </View>
            <View style={[styles.difficultyBadge, { backgroundColor: getDifficultyColor(suggestion.recipe.difficulty) }]}>
              <Text style={styles.difficultyText}>{getDifficultyText(suggestion.recipe.difficulty)}</Text>
            </View>
          </View>
        </View>
        <View style={styles.matchScoreContainer}>
          <Text style={[styles.matchScore, { color: getMatchScoreColor(suggestion.matchScore) }]}>
            {Math.round(suggestion.matchScore)}%
          </Text>
          <Text style={styles.matchScoreLabel}>マッチ</Text>
        </View>
      </View>

      <View style={styles.reasonContainer}>
        <MaterialCommunityIcons name="lightbulb-outline" size={16} color={AppColors.status.warning} />
        <Text style={styles.reasonText}>{suggestion.reason}</Text>
      </View>

      {suggestion.expiringIngredients.length > 0 && (
        <View style={styles.expiringContainer}>
          <MaterialCommunityIcons name="clock-alert-outline" size={16} color={AppColors.status.error} />
          <Text style={styles.expiringText}>
            期限切れ予定: {suggestion.expiringIngredients.join('、')}
          </Text>
        </View>
      )}

      <View style={styles.ingredientsContainer}>
        <Text style={styles.ingredientsTitle}>必要な食材</Text>
        <View style={styles.ingredientsList}>
          {suggestion.recipe.ingredients.map((ingredient, index) => {
            const isAvailable = ingredients.some(item => item.name === ingredient.name);
            const isExpiring = suggestion.expiringIngredients.includes(ingredient.name);
            
            return (
              <View key={index} style={styles.ingredientItem}>
                <MaterialCommunityIcons
                  name={isAvailable ? 'check-circle' : 'circle-outline'}
                  size={16}
                  color={isExpiring ? AppColors.status.error : isAvailable ? AppColors.status.success : AppColors.text.secondary}
                />
                <Text style={[
                  styles.ingredientText,
                  isAvailable && styles.ingredientAvailable,
                  isExpiring && styles.ingredientExpiring
                ]}>
                  {ingredient.name} {ingredient.amount}{ingredient.unit}
                </Text>
              </View>
            );
          })}
        </View>
      </View>

      {suggestion.missingIngredients.length > 0 && (
        <View style={styles.missingContainer}>
          <Text style={styles.missingTitle}>不足食材</Text>
          <Text style={styles.missingText}>{suggestion.missingIngredients.join('、')}</Text>
        </View>
      )}

      <View style={styles.nutritionContainer}>
        <Text style={styles.nutritionTitle}>栄養情報（1人分）</Text>
        <View style={styles.nutritionGrid}>
          <View style={styles.nutritionItem}>
            <Text style={styles.nutritionValue}>{suggestion.recipe.nutritionalInfo.calories}</Text>
            <Text style={styles.nutritionLabel}>kcal</Text>
          </View>
          <View style={styles.nutritionItem}>
            <Text style={styles.nutritionValue}>{suggestion.recipe.nutritionalInfo.protein}g</Text>
            <Text style={styles.nutritionLabel}>たんぱく質</Text>
          </View>
          <View style={styles.nutritionItem}>
            <Text style={styles.nutritionValue}>{suggestion.recipe.nutritionalInfo.carbs}g</Text>
            <Text style={styles.nutritionLabel}>炭水化物</Text>
          </View>
          <View style={styles.nutritionItem}>
            <Text style={styles.nutritionValue}>{suggestion.recipe.nutritionalInfo.fat}g</Text>
            <Text style={styles.nutritionLabel}>脂質</Text>
          </View>
        </View>
      </View>

      <TouchableOpacity
        style={styles.viewRecipeButton}
        onPress={() => router.push(`/fridge/recipe-detail/${suggestion.recipe.id}`)}
      >
        <LinearGradient
          colors={[AppColors.status.success, '#66BB6A']}
          style={styles.viewRecipeButtonGradient}
        >
          <Text style={styles.viewRecipeButtonText}>レシピを見る</Text>
          <MaterialCommunityIcons name="arrow-right" size={20} color="#fff" />
        </LinearGradient>
      </TouchableOpacity>
    </View>
  );

  const renderEmptyState = () => (
    <View style={styles.emptyContainer}>
      <MaterialCommunityIcons name="chef-hat" size={64} color="#B0BEC5" />
      <Text style={styles.emptyTitle}>レシピが見つかりません</Text>
      <Text style={styles.emptySubtitle}>
        冷蔵庫に食材を追加するか、別の条件で検索してみてください
      </Text>
      <TouchableOpacity
        style={styles.addIngredientsButton}
        onPress={() => router.push('/fridge/add')}
      >
        <Text style={styles.addIngredientsButtonText}>食材を追加</Text>
      </TouchableOpacity>
    </View>
  );

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
          <MaterialCommunityIcons name="arrow-left" size={24} color="#fff" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>レシピ提案</Text>
        <TouchableOpacity style={styles.refreshButton} onPress={loadRecipeSuggestions}>
          <MaterialCommunityIcons name="refresh" size={24} color="#fff" />
        </TouchableOpacity>
      </View>

      <View style={styles.tabContainer}>
        <TouchableOpacity
          style={[styles.tab, activeTab === 'all' && styles.activeTab]}
          onPress={() => setActiveTab('all')}
        >
          <Text style={[styles.tabText, activeTab === 'all' && styles.activeTabText]}>
            すべて
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.tab, activeTab === 'expiring' && styles.activeTab]}
          onPress={() => setActiveTab('expiring')}
        >
          <Text style={[styles.tabText, activeTab === 'expiring' && styles.activeTabText]}>
            期限切れ優先
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.tab, activeTab === 'balanced' && styles.activeTab]}
          onPress={() => setActiveTab('balanced')}
        >
          <Text style={[styles.tabText, activeTab === 'balanced' && styles.activeTabText]}>
            栄養バランス
          </Text>
        </TouchableOpacity>
      </View>

      <ScrollView style={styles.scrollView}>
        <View style={styles.content}>
          <Text style={styles.sectionTitle}>{getTabTitle()}</Text>
          
          {loading ? (
            <View style={styles.loadingContainer}>
              <MaterialCommunityIcons name="loading" size={32} color={AppColors.text.secondary} />
              <Text style={styles.loadingText}>レシピを検索中...</Text>
            </View>
          ) : getCurrentSuggestions().length > 0 ? (
            getCurrentSuggestions().map(renderRecipeCard)
          ) : (
            renderEmptyState()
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
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 12,
    backgroundColor: AppColors.status.success,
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
  tabContainer: {
    flexDirection: 'row',
    backgroundColor: AppColors.surface,
    paddingHorizontal: 20,
    paddingVertical: 8,
  },
  tab: {
    flex: 1,
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 8,
    marginHorizontal: 4,
    alignItems: 'center',
  },
  activeTab: {
    backgroundColor: AppColors.status.success,
  },
  tabText: {
    fontSize: 14,
    fontFamily: 'NotoSansJP-Medium',
    color: AppColors.text.secondary,
  },
  activeTabText: {
    color: '#fff',
  },
  scrollView: {
    flex: 1,
  },
  content: {
    padding: 20,
  },
  sectionTitle: {
    fontSize: 20,
    fontFamily: 'NotoSansJP-Bold',
    color: AppColors.text.primary,
    marginBottom: 16,
  },
  recipeCard: {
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
  recipeHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 12,
  },
  recipeInfo: {
    flex: 1,
    marginRight: 12,
  },
  recipeName: {
    fontSize: 18,
    fontFamily: 'NotoSansJP-Bold',
    color: AppColors.text.primary,
    marginBottom: 4,
  },
  recipeDescription: {
    fontSize: 14,
    fontFamily: 'NotoSansJP-Regular',
    color: AppColors.text.secondary,
    marginBottom: 8,
  },
  recipeMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
  },
  metaItem: {
    flexDirection: 'row',
    alignItems: 'center',
    marginRight: 16,
    marginBottom: 4,
  },
  metaText: {
    fontSize: 12,
    fontFamily: 'NotoSansJP-Regular',
    color: AppColors.text.secondary,
    marginLeft: 4,
  },
  difficultyBadge: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 4,
    marginLeft: 8,
  },
  difficultyText: {
    fontSize: 10,
    fontFamily: 'NotoSansJP-Bold',
    color: '#fff',
  },
  matchScoreContainer: {
    alignItems: 'center',
  },
  matchScore: {
    fontSize: 20,
    fontFamily: 'NotoSansJP-Bold',
  },
  matchScoreLabel: {
    fontSize: 10,
    fontFamily: 'NotoSansJP-Regular',
    color: AppColors.text.secondary,
  },
  reasonContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 193, 7, 0.1)',
    padding: 8,
    borderRadius: 8,
    marginBottom: 12,
  },
  reasonText: {
    fontSize: 13,
    fontFamily: 'NotoSansJP-Regular',
    color: AppColors.status.warning,
    marginLeft: 8,
    flex: 1,
  },
  expiringContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(244, 67, 54, 0.1)',
    padding: 8,
    borderRadius: 8,
    marginBottom: 12,
  },
  expiringText: {
    fontSize: 13,
    fontFamily: 'NotoSansJP-Regular',
    color: AppColors.status.error,
    marginLeft: 8,
    flex: 1,
  },
  ingredientsContainer: {
    marginBottom: 12,
  },
  ingredientsTitle: {
    fontSize: 14,
    fontFamily: 'NotoSansJP-Bold',
    color: AppColors.text.primary,
    marginBottom: 8,
  },
  ingredientsList: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  ingredientItem: {
    flexDirection: 'row',
    alignItems: 'center',
    width: '50%',
    marginBottom: 4,
  },
  ingredientText: {
    fontSize: 12,
    fontFamily: 'NotoSansJP-Regular',
    color: AppColors.text.secondary,
    marginLeft: 6,
  },
  ingredientAvailable: {
    color: AppColors.status.success,
  },
  ingredientExpiring: {
    color: AppColors.status.error,
  },
  missingContainer: {
    backgroundColor: 'rgba(156, 156, 156, 0.1)',
    padding: 8,
    borderRadius: 8,
    marginBottom: 12,
  },
  missingTitle: {
    fontSize: 12,
    fontFamily: 'NotoSansJP-Bold',
    color: AppColors.text.secondary,
    marginBottom: 4,
  },
  missingText: {
    fontSize: 12,
    fontFamily: 'NotoSansJP-Regular',
    color: AppColors.text.secondary,
  },
  nutritionContainer: {
    marginBottom: 16,
  },
  nutritionTitle: {
    fontSize: 14,
    fontFamily: 'NotoSansJP-Bold',
    color: AppColors.text.primary,
    marginBottom: 8,
  },
  nutritionGrid: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  nutritionItem: {
    alignItems: 'center',
    flex: 1,
  },
  nutritionValue: {
    fontSize: 16,
    fontFamily: 'NotoSansJP-Bold',
    color: AppColors.text.primary,
  },
  nutritionLabel: {
    fontSize: 10,
    fontFamily: 'NotoSansJP-Regular',
    color: AppColors.text.secondary,
    marginTop: 2,
  },
  viewRecipeButton: {
    borderRadius: 12,
    overflow: 'hidden',
  },
  viewRecipeButtonGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
  },
  viewRecipeButtonText: {
    color: '#fff',
    fontSize: 16,
    fontFamily: 'NotoSansJP-Bold',
    marginRight: 8,
  },
  loadingContainer: {
    alignItems: 'center',
    paddingVertical: 40,
  },
  loadingText: {
    fontSize: 16,
    fontFamily: 'NotoSansJP-Regular',
    color: AppColors.text.secondary,
    marginTop: 8,
  },
  emptyContainer: {
    alignItems: 'center',
    paddingVertical: 40,
  },
  emptyTitle: {
    fontSize: 18,
    fontFamily: 'NotoSansJP-Bold',
    color: AppColors.text.primary,
    marginTop: 16,
    marginBottom: 8,
  },
  emptySubtitle: {
    fontSize: 14,
    fontFamily: 'NotoSansJP-Regular',
    color: AppColors.text.secondary,
    textAlign: 'center',
    lineHeight: 20,
    marginBottom: 20,
  },
  addIngredientsButton: {
    backgroundColor: AppColors.status.success,
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 12,
  },
  addIngredientsButtonText: {
    color: '#fff',
    fontSize: 16,
    fontFamily: 'NotoSansJP-Bold',
  },
});
