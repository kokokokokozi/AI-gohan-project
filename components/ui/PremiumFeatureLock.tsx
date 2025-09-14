import { MaterialCommunityIcons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import React from 'react';
import {
    Dimensions,
    StyleSheet,
    Text,
    TouchableOpacity,
    View,
} from 'react-native';

interface PremiumFeatureLockProps {
  onUpgrade: () => void;
  onClose: () => void;
  title?: string;
  description?: string;
  featureName?: string;
}

const { width } = Dimensions.get('window');

const PremiumFeatureLock: React.FC<PremiumFeatureLockProps> = ({
  onUpgrade,
  onClose,
  title = 'プレミアム機能',
  description = 'この機能はプレミアムプランでのみ利用できます',
  featureName = 'AI機能',
}) => {
  return (
    <View style={styles.container}>
      <View style={styles.overlay}>
        <View style={styles.content}>
          {/* 閉じるボタン */}
          <TouchableOpacity
            style={styles.closeButton}
            onPress={onClose}
            activeOpacity={0.8}
          >
            <MaterialCommunityIcons name="close" size={20} color="#999" />
          </TouchableOpacity>
          <View style={styles.iconContainer}>
            <MaterialCommunityIcons name="crown" size={48} color="#FFD700" />
          </View>
          
          <Text style={styles.title}>{title}</Text>
          <Text style={styles.description}>{description}</Text>
          
          <View style={styles.featureBadge}>
            <MaterialCommunityIcons name="star" size={16} color="#FFD700" />
            <Text style={styles.featureName}>{featureName}</Text>
          </View>

          <View style={styles.buttonContainer}>
            <TouchableOpacity
              style={styles.cancelButton}
              onPress={onClose}
              activeOpacity={0.8}
            >
              <Text style={styles.cancelButtonText}>キャンセル</Text>
            </TouchableOpacity>
            
            <TouchableOpacity
              style={styles.upgradeButton}
              onPress={onUpgrade}
              activeOpacity={0.8}
            >
              <LinearGradient
                colors={['#FF6B35', '#FF8E53']}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 0 }}
                style={styles.upgradeButtonGradient}
              >
                <MaterialCommunityIcons name="crown" size={20} color="#fff" />
                <Text style={styles.upgradeButtonText}>プレミアムプラン</Text>
              </LinearGradient>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    zIndex: 1000,
  },
  overlay: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 20,
    position: 'relative',
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
  },
  closeButton: {
    position: 'absolute',
    top: 16,
    right: 16,
    zIndex: 1001,
    padding: 8,
    backgroundColor: '#F5F5F5',
    borderRadius: 16,
  },
  content: {
    alignItems: 'center',
    maxWidth: 320,
    backgroundColor: '#fff',
    borderRadius: 24,
    paddingHorizontal: 24,
    paddingVertical: 32,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.15,
    shadowRadius: 20,
    elevation: 10,
  },
  iconContainer: {
    marginBottom: 24,
    padding: 24,
    backgroundColor: '#FFF8F2',
    borderRadius: 60,
    shadowColor: '#FFD700',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.3,
    shadowRadius: 12,
    elevation: 8,
  },
  title: {
    fontSize: 26,
    color: '#2C3E50',
    fontFamily: 'NotoSansJP-Bold',
    textAlign: 'center',
    marginBottom: 16,
    letterSpacing: 0.5,
  },
  description: {
    fontSize: 16,
    color: '#7F8C8D',
    fontFamily: 'NotoSansJP-Regular',
    textAlign: 'center',
    lineHeight: 26,
    marginBottom: 24,
    paddingHorizontal: 8,
  },
  featureBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFF8F2',
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 25,
    marginBottom: 28,
    gap: 10,
    borderWidth: 1,
    borderColor: '#FFE0CC',
  },
  featureName: {
    fontSize: 15,
    color: '#FF6B35',
    fontFamily: 'NotoSansJP-Bold',
    letterSpacing: 0.3,
  },
  buttonContainer: {
    flexDirection: 'column',
    gap: 16,
    width: '100%',
  },
  cancelButton: {
    backgroundColor: '#F8F9FA',
    borderWidth: 1,
    borderColor: '#E9ECEF',
    paddingVertical: 18,
    paddingHorizontal: 32,
    borderRadius: 25,
    alignItems: 'center',
  },
  cancelButtonText: {
    color: '#666666',
    fontSize: 16,
    fontFamily: 'NotoSansJP-Medium',
    letterSpacing: 0.5,
  },
  upgradeButton: {
    borderRadius: 25,
    overflow: 'hidden',
    shadowColor: '#FF6B35',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.4,
    shadowRadius: 12,
    elevation: 8,
  },
  upgradeButtonGradient: {
    paddingVertical: 20,
    paddingHorizontal: 24,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    minHeight: 60,
  },
  upgradeButtonText: {
    color: '#fff',
    fontSize: 16,
    fontFamily: 'NotoSansJP-Bold',
    letterSpacing: 0.3,
    textAlign: 'center',
  },
});

export default PremiumFeatureLock;

