import AsyncStorage from '@react-native-async-storage/async-storage';
import NetInfo from '@react-native-community/netinfo';
import { BuyListItem, FridgeItem, PurchaseHistory } from '../types';

export class OfflineService {
  private static instance: OfflineService;
  private isOnline: boolean = true;
  private pendingActions: PendingAction[] = [];
  private listeners: ((isOnline: boolean) => void)[] = [];

  constructor() {
    this.initializeNetworkListener();
  }

  static getInstance(): OfflineService {
    if (!OfflineService.instance) {
      OfflineService.instance = new OfflineService();
    }
    return OfflineService.instance;
  }

  // ネットワーク状態の監視を初期化
  private async initializeNetworkListener() {
    const netInfo = await NetInfo.fetch();
    this.isOnline = netInfo.isConnected ?? false;

    NetInfo.addEventListener(state => {
      const wasOffline = !this.isOnline;
      this.isOnline = state.isConnected ?? false;
      
      // オフラインからオンラインに戻った時
      if (wasOffline && this.isOnline) {
        this.syncPendingActions();
      }
      
      // リスナーに通知
      this.listeners.forEach(listener => listener(this.isOnline));
    });
  }

  // ネットワーク状態のリスナーを追加
  addNetworkListener(listener: (isOnline: boolean) => void): () => void {
    this.listeners.push(listener);
    // 現在の状態を即座に通知
    listener(this.isOnline);
    
    // リスナーを削除する関数を返す
    return () => {
      const index = this.listeners.indexOf(listener);
      if (index > -1) {
        this.listeners.splice(index, 1);
      }
    };
  }

  // ネットワーク状態を取得
  getNetworkStatus(): boolean {
    return this.isOnline;
  }

  // オフライン時のデータ保存
  async saveOfflineData(key: string, data: any): Promise<void> {
    try {
      const timestamp = Date.now();
      const offlineData = {
        data,
        timestamp,
        synced: false,
      };
      
      await AsyncStorage.setItem(`offline_${key}`, JSON.stringify(offlineData));
    } catch (error) {
      console.error('オフラインデータの保存に失敗しました:', error);
      throw error;
    }
  }

  // オフライン時のデータ取得
  async getOfflineData(key: string): Promise<any | null> {
    try {
      const data = await AsyncStorage.getItem(`offline_${key}`);
      if (data) {
        const parsed = JSON.parse(data);
        return parsed.data;
      }
      return null;
    } catch (error) {
      console.error('オフラインデータの取得に失敗しました:', error);
      return null;
    }
  }

  // オフライン時のアクションをキューに追加
  async queueAction(action: PendingAction): Promise<void> {
    try {
      this.pendingActions.push(action);
      await this.saveOfflineData('pendingActions', this.pendingActions);
    } catch (error) {
      console.error('アクションのキューイングに失敗しました:', error);
      throw error;
    }
  }

  // 保留中のアクションを同期
  async syncPendingActions(): Promise<void> {
    if (!this.isOnline || this.pendingActions.length === 0) {
      return;
    }

    console.log(`${this.pendingActions.length}件の保留アクションを同期中...`);

    const actionsToSync = [...this.pendingActions];
    const successfulActions: PendingAction[] = [];
    const failedActions: PendingAction[] = [];

    for (const action of actionsToSync) {
      try {
        await this.executeAction(action);
        successfulActions.push(action);
      } catch (error) {
        console.error('アクションの実行に失敗しました:', error);
        failedActions.push(action);
      }
    }

    // 成功したアクションを削除
    this.pendingActions = failedActions;
    await this.saveOfflineData('pendingActions', this.pendingActions);

    console.log(`同期完了: 成功 ${successfulActions.length}件, 失敗 ${failedActions.length}件`);
  }

  // アクションを実行
  private async executeAction(action: PendingAction): Promise<void> {
    // ここで実際のFirebase操作を実行
    // 例: buyListService.addItem(action.data)
    console.log('アクションを実行:', action.type, action.data);
    
    // 実際の実装では、各サービスに委譲する
    // switch (action.type) {
    //   case 'ADD_BUY_LIST_ITEM':
    //     await buyListService.addItem(action.data);
    //     break;
    //   case 'UPDATE_BUY_LIST_ITEM':
    //     await buyListService.updateItem(action.id, action.data);
    //     break;
    //   // 他のアクションタイプ...
    // }
  }

  // 買い物リストアイテムをオフライン保存
  async saveBuyListItemOffline(item: BuyListItem): Promise<void> {
    const key = `buyListItem_${item.id}`;
    await this.saveOfflineData(key, item);
    
    // 同期用のアクションをキューに追加
    await this.queueAction({
      type: 'ADD_BUY_LIST_ITEM',
      id: item.id,
      data: item,
      timestamp: Date.now(),
    });
  }

  // 冷蔵庫アイテムをオフライン保存
  async saveFridgeItemOffline(item: FridgeItem): Promise<void> {
    const key = `fridgeItem_${item.id}`;
    await this.saveOfflineData(key, item);
    
    await this.queueAction({
      type: 'ADD_FRIDGE_ITEM',
      id: item.id,
      data: item,
      timestamp: Date.now(),
    });
  }

  // 購買履歴をオフライン保存
  async savePurchaseHistoryOffline(purchase: PurchaseHistory): Promise<void> {
    const key = `purchase_${purchase.id}`;
    await this.saveOfflineData(key, purchase);
    
    await this.queueAction({
      type: 'ADD_PURCHASE_HISTORY',
      id: purchase.id,
      data: purchase,
      timestamp: Date.now(),
    });
  }

  // オフライン時の買い物リストを取得
  async getOfflineBuyListItems(): Promise<BuyListItem[]> {
    try {
      const keys = await AsyncStorage.getAllKeys();
      const buyListKeys = keys.filter(key => key.startsWith('offline_buyListItem_'));
      
      const items: BuyListItem[] = [];
      for (const key of buyListKeys) {
        const data = await this.getOfflineData(key);
        if (data) {
          items.push(data);
        }
      }
      
      return items.sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
    } catch (error) {
      console.error('オフライン買い物リストの取得に失敗しました:', error);
      return [];
    }
  }

  // オフライン時の冷蔵庫アイテムを取得
  async getOfflineFridgeItems(): Promise<FridgeItem[]> {
    try {
      const keys = await AsyncStorage.getAllKeys();
      const fridgeKeys = keys.filter(key => key.startsWith('offline_fridgeItem_'));
      
      const items: FridgeItem[] = [];
      for (const key of fridgeKeys) {
        const data = await this.getOfflineData(key);
        if (data) {
          items.push(data);
        }
      }
      
      return items.sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
    } catch (error) {
      console.error('オフライン冷蔵庫アイテムの取得に失敗しました:', error);
      return [];
    }
  }

  // 同期済みデータをクリア
  async clearSyncedData(): Promise<void> {
    try {
      const keys = await AsyncStorage.getAllKeys();
      const offlineKeys = keys.filter(key => key.startsWith('offline_'));
      
      for (const key of offlineKeys) {
        const data = await AsyncStorage.getItem(key);
        if (data) {
          const parsed = JSON.parse(data);
          if (parsed.synced) {
            await AsyncStorage.removeItem(key);
          }
        }
      }
    } catch (error) {
      console.error('同期済みデータのクリアに失敗しました:', error);
    }
  }

  // 保留中のアクション数を取得
  getPendingActionsCount(): number {
    return this.pendingActions.length;
  }

  // オフライン状態の表示用メッセージを取得
  getOfflineStatusMessage(): string {
    if (!this.isOnline) {
      const pendingCount = this.pendingActions.length;
      if (pendingCount > 0) {
        return `オフライン中 (${pendingCount}件の変更が保留中)`;
      }
      return 'オフライン中';
    }
    return 'オンライン';
  }
}

// 保留中のアクションの型定義
export interface PendingAction {
  type: string;
  id: string;
  data: any;
  timestamp: number;
}

export const offlineService = OfflineService.getInstance();
