import { AppColors } from '@/constants/Colors';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useEffect, useState } from 'react';
import { Animated, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { offlineService } from '../services/offlineService';

interface NetworkStatusBarProps {
  onPress?: () => void;
}

export default function NetworkStatusBar({ onPress }: NetworkStatusBarProps) {
  const [isOnline, setIsOnline] = useState(true);
  const [pendingCount, setPendingCount] = useState(0);
  const [fadeAnim] = useState(new Animated.Value(0));

  useEffect(() => {
    const unsubscribe = offlineService.addNetworkListener((online) => {
      setIsOnline(online);
      
      // アニメーション
      Animated.timing(fadeAnim, {
        toValue: online ? 0 : 1,
        duration: 300,
        useNativeDriver: true,
      }).start();
    });

    // 保留中のアクション数を更新
    const updatePendingCount = () => {
      setPendingCount(offlineService.getPendingActionsCount());
    };

    updatePendingCount();
    const interval = setInterval(updatePendingCount, 1000);

    return () => {
      unsubscribe();
      clearInterval(interval);
    };
  }, [fadeAnim]);

  // オンライン時は表示しない
  if (isOnline && pendingCount === 0) {
    return null;
  }

  const getStatusColor = () => {
    if (!isOnline) return AppColors.status.error;
    if (pendingCount > 0) return AppColors.status.warning;
    return AppColors.status.success;
  };

  const getStatusIcon = () => {
    if (!isOnline) return 'wifi-off';
    if (pendingCount > 0) return 'sync-alert';
    return 'wifi';
  };

  const getStatusText = () => {
    if (!isOnline) return 'オフライン中';
    if (pendingCount > 0) return `${pendingCount}件の変更が保留中`;
    return '同期中...';
  };

  return (
    <Animated.View 
      style={[
        styles.container,
        { 
          backgroundColor: getStatusColor(),
          opacity: fadeAnim,
        }
      ]}
    >
      <TouchableOpacity
        style={styles.content}
        onPress={onPress}
        activeOpacity={0.8}
        accessible={true}
        accessibilityLabel={getStatusText()}
        accessibilityHint="タップして詳細を表示"
        accessibilityRole="button"
      >
        <MaterialCommunityIcons 
          name={getStatusIcon()} 
          size={16} 
          color="#fff" 
        />
        <Text style={styles.text}>{getStatusText()}</Text>
        {pendingCount > 0 && (
          <View style={styles.badge}>
            <Text style={styles.badgeText}>{pendingCount}</Text>
          </View>
        )}
      </TouchableOpacity>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    zIndex: 1000,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 4,
    elevation: 5,
  },
  content: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 16,
    paddingVertical: 8,
    gap: 8,
  },
  text: {
    color: '#fff',
    fontSize: 14,
    fontFamily: 'NotoSansJP-Medium',
  },
  badge: {
    backgroundColor: 'rgba(255, 255, 255, 0.3)',
    borderRadius: 10,
    paddingHorizontal: 6,
    paddingVertical: 2,
    minWidth: 20,
    alignItems: 'center',
  },
  badgeText: {
    color: '#fff',
    fontSize: 12,
    fontFamily: 'NotoSansJP-Bold',
  },
});
