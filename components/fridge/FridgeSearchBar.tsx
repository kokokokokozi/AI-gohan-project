import { AppColors } from '@/constants/Colors';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useState } from 'react';
import { StyleSheet, TextInput, TouchableOpacity, View } from 'react-native';

interface FridgeSearchBarProps {
  onSearch: (query: string) => void;
  onFilter: (category: string | null) => void;
  selectedCategory: string | null;
}

const categories = [
  { key: null, label: 'すべて', icon: 'view-grid' },
  { key: '野菜', label: '野菜', icon: 'food-apple' },
  { key: '肉類', label: '肉類', icon: 'food-steak' },
  { key: '魚介類', label: '魚介類', icon: 'fish' },
  { key: '卵・乳製品', label: '卵・乳製品', icon: 'food-variant' },
  { key: '主食', label: '主食', icon: 'rice' },
  { key: '調味料', label: '調味料', icon: 'bottle-tonic' },
];

export default function FridgeSearchBar({ onSearch, onFilter, selectedCategory }: FridgeSearchBarProps) {
  const [searchQuery, setSearchQuery] = useState('');

  const handleSearch = (text: string) => {
    setSearchQuery(text);
    onSearch(text);
  };

  return (
    <View style={styles.container}>
      {/* 検索バー */}
      <View style={styles.searchContainer}>
        <MaterialCommunityIcons name="magnify" size={20} color={AppColors.text.secondary} />
        <TextInput
          style={styles.searchInput}
          placeholder="食材を検索..."
          placeholderTextColor={AppColors.text.secondary}
          value={searchQuery}
          onChangeText={handleSearch}
        />
        {searchQuery.length > 0 && (
          <TouchableOpacity onPress={() => handleSearch('')}>
            <MaterialCommunityIcons name="close-circle" size={20} color={AppColors.text.secondary} />
          </TouchableOpacity>
        )}
      </View>

      {/* カテゴリフィルタ */}
      <View style={styles.categoryContainer}>
        {categories.map((category) => (
          <TouchableOpacity
            key={category.key || 'all'}
            style={[
              styles.categoryChip,
              selectedCategory === category.key && styles.categoryChipSelected
            ]}
            onPress={() => onFilter(category.key)}
          >
            <MaterialCommunityIcons
              name={category.icon as any}
              size={16}
              color={selectedCategory === category.key ? '#fff' : AppColors.text.secondary}
            />
            <Text style={[
              styles.categoryText,
              selectedCategory === category.key && styles.categoryTextSelected
            ]}>
              {category.label}
            </Text>
          </TouchableOpacity>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: AppColors.surface,
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: AppColors.background,
  },
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: AppColors.background,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 8,
    marginBottom: 12,
  },
  searchInput: {
    flex: 1,
    marginLeft: 8,
    fontSize: 16,
    fontFamily: 'NotoSansJP-Regular',
    color: AppColors.text.primary,
  },
  categoryContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  categoryChip: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: AppColors.background,
    borderRadius: 16,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderWidth: 1,
    borderColor: AppColors.background,
  },
  categoryChipSelected: {
    backgroundColor: AppColors.status.success,
    borderColor: AppColors.status.success,
  },
  categoryText: {
    marginLeft: 4,
    fontSize: 12,
    fontFamily: 'NotoSansJP-Medium',
    color: AppColors.text.secondary,
  },
  categoryTextSelected: {
    color: '#fff',
  },
});
