import { AppColors } from '@/constants/Colors';
import { familyService } from '@/services/familyService';
import { FamilyGroup, FamilyMember } from '@/types';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { Alert, Modal, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

export default function FamilySharingScreen() {
  const router = useRouter();
  const [familyGroups, setFamilyGroups] = useState<FamilyGroup[]>([]);
  const [loading, setLoading] = useState(true);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showJoinModal, setShowJoinModal] = useState(false);
  const [newGroupName, setNewGroupName] = useState('');
  const [joinCode, setJoinCode] = useState('');
  const [currentUserId] = useState('user123'); // 実際のアプリでは認証から取得

  useEffect(() => {
    loadFamilyGroups();
  }, []);

  const loadFamilyGroups = async () => {
    try {
      setLoading(true);
      const groups = await familyService.getUserFamilyGroups(currentUserId);
      setFamilyGroups(groups);
    } catch (error) {
      console.error('家族グループの読み込みに失敗しました:', error);
      Alert.alert('エラー', '家族グループの読み込みに失敗しました');
    } finally {
      setLoading(false);
    }
  };

  const handleCreateGroup = async () => {
    if (!newGroupName.trim()) {
      Alert.alert('エラー', 'グループ名を入力してください');
      return;
    }

    try {
      const newGroup: Omit<FamilyGroup, 'id' | 'createdAt' | 'updatedAt'> = {
        name: newGroupName.trim(),
        ownerId: currentUserId,
        members: [{
          userId: currentUserId,
          role: 'owner',
          permissions: ['read', 'write', 'delete', 'manage_members'],
          joinedAt: new Date(),
        }],
        settings: familyService.getDefaultFamilySettings(),
      };

      const groupId = await familyService.createFamilyGroup(newGroup);
      Alert.alert('成功', '家族グループを作成しました');
      setNewGroupName('');
      setShowCreateModal(false);
      loadFamilyGroups();
    } catch (error) {
      console.error('グループ作成に失敗しました:', error);
      Alert.alert('エラー', 'グループの作成に失敗しました');
    }
  };

  const handleJoinGroup = async () => {
    if (!joinCode.trim()) {
      Alert.alert('エラー', '招待コードを入力してください');
      return;
    }

    try {
      // 実際の実装では、招待コードからグループIDを取得
      const groupId = joinCode.trim();
      const group = await familyService.getFamilyGroup(groupId);
      
      if (!group) {
        Alert.alert('エラー', '無効な招待コードです');
        return;
      }

      const newMember: FamilyMember = {
        userId: currentUserId,
        role: 'member',
        permissions: familyService.getDefaultMemberPermissions(),
        joinedAt: new Date(),
      };

      await familyService.addFamilyMember(groupId, newMember);
      Alert.alert('成功', '家族グループに参加しました');
      setJoinCode('');
      setShowJoinModal(false);
      loadFamilyGroups();
    } catch (error) {
      console.error('グループ参加に失敗しました:', error);
      Alert.alert('エラー', 'グループへの参加に失敗しました');
    }
  };

  const handleLeaveGroup = async (groupId: string, groupName: string) => {
    Alert.alert(
      'グループを退出',
      `「${groupName}」から退出しますか？`,
      [
        { text: 'キャンセル', style: 'cancel' },
        {
          text: '退出',
          style: 'destructive',
          onPress: async () => {
            try {
              await familyService.removeFamilyMember(groupId, currentUserId);
              Alert.alert('成功', 'グループから退出しました');
              loadFamilyGroups();
            } catch (error) {
              console.error('グループ退出に失敗しました:', error);
              Alert.alert('エラー', 'グループからの退出に失敗しました');
            }
          }
        }
      ]
    );
  };

  const renderFamilyGroup = (group: FamilyGroup) => {
    const isOwner = group.ownerId === currentUserId;
    const memberCount = group.members.length;

    return (
      <View key={group.id} style={styles.groupCard}>
        <View style={styles.groupHeader}>
          <View style={styles.groupInfo}>
            <Text style={styles.groupName}>{group.name}</Text>
            <Text style={styles.memberCount}>{memberCount}名のメンバー</Text>
          </View>
          {isOwner && (
            <View style={styles.ownerBadge}>
              <Text style={styles.ownerText}>オーナー</Text>
            </View>
          )}
        </View>

        <View style={styles.groupActions}>
          <TouchableOpacity
            style={styles.actionButton}
            onPress={() => {
              // グループ詳細画面に遷移
              router.push({
                pathname: '/buy_list/family-detail',
                params: { groupId: group.id }
              } as any);
            }}
            accessible={true}
            accessibilityLabel={`${group.name}の詳細を表示`}
            accessibilityHint="タップしてグループの詳細情報を表示します"
            accessibilityRole="button"
          >
            <MaterialCommunityIcons name="eye" size={20} color={AppColors.status.success} />
            <Text style={styles.actionButtonText}>詳細</Text>
          </TouchableOpacity>

          {!isOwner && (
            <TouchableOpacity
              style={[styles.actionButton, styles.leaveButton]}
              onPress={() => handleLeaveGroup(group.id, group.name)}
              accessible={true}
              accessibilityLabel={`${group.name}から退出`}
              accessibilityHint="タップしてグループから退出します"
              accessibilityRole="button"
            >
              <MaterialCommunityIcons name="exit-to-app" size={20} color={AppColors.status.error} />
              <Text style={[styles.actionButtonText, styles.leaveButtonText]}>退出</Text>
            </TouchableOpacity>
          )}
        </View>
      </View>
    );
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
          <Text style={styles.headerTitle}>家族共有</Text>
          <View style={styles.headerRight} />
        </View>
      </LinearGradient>

      <ScrollView style={styles.scrollView} contentContainerStyle={styles.scrollContent}>
        <View style={styles.mainContent}>
          {/* 作成・参加ボタン */}
          <View style={styles.actionButtons}>
            <TouchableOpacity
              style={styles.primaryButton}
              onPress={() => setShowCreateModal(true)}
              accessible={true}
              accessibilityLabel="新しい家族グループを作成"
              accessibilityHint="タップして新しい家族グループを作成します"
              accessibilityRole="button"
            >
              <MaterialCommunityIcons name="plus" size={24} color="#fff" />
              <Text style={styles.primaryButtonText}>グループ作成</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.secondaryButton}
              onPress={() => setShowJoinModal(true)}
              accessible={true}
              accessibilityLabel="家族グループに参加"
              accessibilityHint="タップして招待コードで家族グループに参加します"
              accessibilityRole="button"
            >
              <MaterialCommunityIcons name="account-plus" size={24} color={AppColors.status.success} />
              <Text style={styles.secondaryButtonText}>グループ参加</Text>
            </TouchableOpacity>
          </View>

          {/* 家族グループ一覧 */}
          <View style={styles.groupsSection}>
            <Text style={styles.sectionTitle}>参加中のグループ</Text>
            
            {loading ? (
              <View style={styles.loadingContainer}>
                <MaterialCommunityIcons name="loading" size={32} color={AppColors.text.secondary} />
                <Text style={styles.loadingText}>読み込み中...</Text>
              </View>
            ) : familyGroups.length === 0 ? (
              <View style={styles.emptyContainer}>
                <MaterialCommunityIcons name="account-group-outline" size={64} color="#B0BEC5" />
                <Text style={styles.emptyTitle}>参加中のグループがありません</Text>
                <Text style={styles.emptyText}>
                  グループを作成するか、招待コードで参加してください
                </Text>
              </View>
            ) : (
              familyGroups.map(renderFamilyGroup)
            )}
          </View>
        </View>
      </ScrollView>

      {/* グループ作成モーダル */}
      <Modal
        visible={showCreateModal}
        transparent={true}
        animationType="fade"
        onRequestClose={() => setShowCreateModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>新しいグループを作成</Text>
            
            <TextInput
              style={styles.textInput}
              placeholder="グループ名を入力"
              value={newGroupName}
              onChangeText={setNewGroupName}
              accessible={true}
              accessibilityLabel="グループ名入力"
              accessibilityHint="新しいグループの名前を入力してください"
            />

            <View style={styles.modalActions}>
              <TouchableOpacity
                style={styles.cancelButton}
                onPress={() => {
                  setNewGroupName('');
                  setShowCreateModal(false);
                }}
                accessible={true}
                accessibilityLabel="キャンセル"
                accessibilityHint="タップしてモーダルを閉じます"
                accessibilityRole="button"
              >
                <Text style={styles.cancelButtonText}>キャンセル</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.confirmButton}
                onPress={handleCreateGroup}
                accessible={true}
                accessibilityLabel="作成"
                accessibilityHint="タップしてグループを作成します"
                accessibilityRole="button"
              >
                <Text style={styles.confirmButtonText}>作成</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* グループ参加モーダル */}
      <Modal
        visible={showJoinModal}
        transparent={true}
        animationType="fade"
        onRequestClose={() => setShowJoinModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>グループに参加</Text>
            
            <TextInput
              style={styles.textInput}
              placeholder="招待コードを入力"
              value={joinCode}
              onChangeText={setJoinCode}
              accessible={true}
              accessibilityLabel="招待コード入力"
              accessibilityHint="グループの招待コードを入力してください"
            />

            <View style={styles.modalActions}>
              <TouchableOpacity
                style={styles.cancelButton}
                onPress={() => {
                  setJoinCode('');
                  setShowJoinModal(false);
                }}
                accessible={true}
                accessibilityLabel="キャンセル"
                accessibilityHint="タップしてモーダルを閉じます"
                accessibilityRole="button"
              >
                <Text style={styles.cancelButtonText}>キャンセル</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.confirmButton}
                onPress={handleJoinGroup}
                accessible={true}
                accessibilityLabel="参加"
                accessibilityHint="タップしてグループに参加します"
                accessibilityRole="button"
              >
                <Text style={styles.confirmButtonText}>参加</Text>
              </TouchableOpacity>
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
  },
  backButton: {
    padding: 4,
  },
  headerTitle: {
    fontSize: 18,
    color: AppColors.text.primary,
    fontFamily: 'NotoSansJP-Bold',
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
  },
  actionButtons: {
    gap: 12,
    marginBottom: 32,
  },
  primaryButton: {
    backgroundColor: AppColors.status.success,
    borderRadius: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 16,
    paddingHorizontal: 20,
    gap: 12,
    shadowColor: AppColors.status.success,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 6,
  },
  primaryButtonText: {
    color: '#fff',
    fontSize: 16,
    fontFamily: 'NotoSansJP-Bold',
  },
  secondaryButton: {
    backgroundColor: AppColors.background,
    borderRadius: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 16,
    paddingHorizontal: 20,
    gap: 12,
    borderWidth: 2,
    borderColor: AppColors.status.success,
  },
  secondaryButtonText: {
    color: AppColors.status.success,
    fontSize: 16,
    fontFamily: 'NotoSansJP-Bold',
  },
  groupsSection: {
    gap: 16,
  },
  sectionTitle: {
    fontSize: 20,
    fontFamily: 'NotoSansJP-Bold',
    color: AppColors.text.primary,
    marginBottom: 8,
  },
  groupCard: {
    backgroundColor: AppColors.surface,
    borderRadius: 16,
    padding: 16,
    shadowColor: AppColors.shadow.light,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 3,
  },
  groupHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  groupInfo: {
    flex: 1,
  },
  groupName: {
    fontSize: 18,
    fontFamily: 'NotoSansJP-Bold',
    color: AppColors.text.primary,
    marginBottom: 4,
  },
  memberCount: {
    fontSize: 14,
    fontFamily: 'NotoSansJP-Regular',
    color: AppColors.text.secondary,
  },
  ownerBadge: {
    backgroundColor: AppColors.status.success,
    borderRadius: 12,
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  ownerText: {
    color: '#fff',
    fontSize: 12,
    fontFamily: 'NotoSansJP-Bold',
  },
  groupActions: {
    flexDirection: 'row',
    gap: 12,
  },
  actionButton: {
    flex: 1,
    backgroundColor: AppColors.background,
    borderRadius: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 10,
    paddingHorizontal: 16,
    gap: 6,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  actionButtonText: {
    fontSize: 14,
    fontFamily: 'NotoSansJP-Medium',
    color: AppColors.text.primary,
  },
  leaveButton: {
    borderColor: AppColors.status.error,
  },
  leaveButtonText: {
    color: AppColors.status.error,
  },
  loadingContainer: {
    alignItems: 'center',
    paddingVertical: 40,
  },
  loadingText: {
    color: AppColors.text.secondary,
    fontSize: 16,
    fontFamily: 'NotoSansJP-Regular',
    marginTop: 12,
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
  emptyText: {
    fontSize: 14,
    fontFamily: 'NotoSansJP-Regular',
    color: AppColors.text.secondary,
    textAlign: 'center',
    lineHeight: 20,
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
    padding: 24,
    width: '100%',
    maxWidth: 400,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.25,
    shadowRadius: 20,
    elevation: 10,
  },
  modalTitle: {
    fontSize: 18,
    fontFamily: 'NotoSansJP-Bold',
    color: AppColors.text.primary,
    marginBottom: 20,
    textAlign: 'center',
  },
  textInput: {
    backgroundColor: AppColors.background,
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 12,
    fontSize: 16,
    fontFamily: 'NotoSansJP-Regular',
    color: AppColors.text.primary,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    marginBottom: 20,
  },
  modalActions: {
    flexDirection: 'row',
    gap: 12,
  },
  cancelButton: {
    flex: 1,
    backgroundColor: AppColors.background,
    borderRadius: 12,
    paddingVertical: 14,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  cancelButtonText: {
    fontSize: 16,
    fontFamily: 'NotoSansJP-Bold',
    color: AppColors.text.secondary,
  },
  confirmButton: {
    flex: 1,
    backgroundColor: AppColors.status.success,
    borderRadius: 12,
    paddingVertical: 14,
    alignItems: 'center',
  },
  confirmButtonText: {
    fontSize: 16,
    fontFamily: 'NotoSansJP-Bold',
    color: '#fff',
  },
});
