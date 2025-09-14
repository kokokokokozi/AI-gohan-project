import {
    addDoc,
    arrayRemove,
    arrayUnion,
    collection,
    deleteDoc,
    doc,
    getDoc,
    getDocs,
    onSnapshot,
    query,
    serverTimestamp,
    updateDoc,
    where
} from 'firebase/firestore';
import { db } from '../config/firebase';
import { FamilyGroup, FamilyMember, Permission } from '../types';

export class FamilyService {
  private collectionName = 'familyGroups';

  // 家族グループを作成
  async createFamilyGroup(groupData: Omit<FamilyGroup, 'id' | 'createdAt' | 'updatedAt'>): Promise<string> {
    try {
      const docRef = await addDoc(collection(db, this.collectionName), {
        ...groupData,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      return docRef.id;
    } catch (error) {
      console.error('家族グループの作成に失敗しました:', error);
      throw error;
    }
  }

  // 家族グループを取得
  async getFamilyGroup(groupId: string): Promise<FamilyGroup | null> {
    try {
      const docRef = doc(db, this.collectionName, groupId);
      const docSnap = await getDoc(docRef);
      
      if (docSnap.exists()) {
        const data = docSnap.data();
        return {
          id: docSnap.id,
          ...data,
          createdAt: data.createdAt?.toDate() || new Date(),
          updatedAt: data.updatedAt?.toDate() || new Date(),
        } as FamilyGroup;
      }
      return null;
    } catch (error) {
      console.error('家族グループの取得に失敗しました:', error);
      throw error;
    }
  }

  // ユーザーの家族グループを取得
  async getUserFamilyGroups(userId: string): Promise<FamilyGroup[]> {
    try {
      const q = query(
        collection(db, this.collectionName),
        where('members', 'array-contains', { userId, role: 'member' })
      );
      
      const querySnapshot = await getDocs(q);
      const groups: FamilyGroup[] = [];
      
      querySnapshot.forEach((doc) => {
        const data = doc.data();
        groups.push({
          id: doc.id,
          ...data,
          createdAt: data.createdAt?.toDate() || new Date(),
          updatedAt: data.updatedAt?.toDate() || new Date(),
        } as FamilyGroup);
      });
      
      return groups;
    } catch (error) {
      console.error('ユーザーの家族グループ取得に失敗しました:', error);
      throw error;
    }
  }

  // 家族メンバーを追加
  async addFamilyMember(groupId: string, member: FamilyMember): Promise<void> {
    try {
      const docRef = doc(db, this.collectionName, groupId);
      await updateDoc(docRef, {
        members: arrayUnion(member),
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      console.error('家族メンバーの追加に失敗しました:', error);
      throw error;
    }
  }

  // 家族メンバーを削除
  async removeFamilyMember(groupId: string, userId: string): Promise<void> {
    try {
      const group = await this.getFamilyGroup(groupId);
      if (!group) throw new Error('家族グループが見つかりません');

      const memberToRemove = group.members.find(m => m.userId === userId);
      if (!memberToRemove) throw new Error('メンバーが見つかりません');

      const docRef = doc(db, this.collectionName, groupId);
      await updateDoc(docRef, {
        members: arrayRemove(memberToRemove),
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      console.error('家族メンバーの削除に失敗しました:', error);
      throw error;
    }
  }

  // 家族設定を更新
  async updateFamilySettings(groupId: string, settings: Partial<FamilyGroup['settings']>): Promise<void> {
    try {
      const docRef = doc(db, this.collectionName, groupId);
      await updateDoc(docRef, {
        'settings': settings,
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      console.error('家族設定の更新に失敗しました:', error);
      throw error;
    }
  }

  // 家族グループを削除
  async deleteFamilyGroup(groupId: string): Promise<void> {
    try {
      const docRef = doc(db, this.collectionName, groupId);
      await deleteDoc(docRef);
    } catch (error) {
      console.error('家族グループの削除に失敗しました:', error);
      throw error;
    }
  }

  // リアルタイムで家族グループを監視
  subscribeToFamilyGroup(groupId: string, callback: (group: FamilyGroup | null) => void): () => void {
    const docRef = doc(db, this.collectionName, groupId);
    
    const unsubscribe = onSnapshot(docRef, (docSnap) => {
      if (docSnap.exists()) {
        const data = docSnap.data();
        const group: FamilyGroup = {
          id: docSnap.id,
          ...data,
          createdAt: data.createdAt?.toDate() || new Date(),
          updatedAt: data.updatedAt?.toDate() || new Date(),
        } as FamilyGroup;
        callback(group);
      } else {
        callback(null);
      }
    }, (error) => {
      console.error('家族グループの監視エラー:', error);
      callback(null);
    });

    return unsubscribe;
  }

  // メンバーの権限をチェック
  checkPermission(group: FamilyGroup, userId: string, requiredPermission: Permission): boolean {
    const member = group.members.find(m => m.userId === userId);
    if (!member) return false;

    // オーナーはすべての権限を持つ
    if (member.role === 'owner') return true;

    // メンバーの権限をチェック
    return member.permissions.includes(requiredPermission);
  }

  // デフォルトのメンバー権限を取得
  getDefaultMemberPermissions(): Permission[] {
    return ['read', 'write'];
  }

  // デフォルトの家族設定を取得
  getDefaultFamilySettings(): FamilyGroup['settings'] {
    return {
      allowGuestAccess: false,
      requireApprovalForNewItems: false,
      enableNotifications: true,
      notificationSettings: {
        itemAdded: true,
        itemCompleted: true,
        itemDeleted: false,
        memberJoined: true,
        memberLeft: true,
      },
    };
  }
}

export const familyService = new FamilyService();
