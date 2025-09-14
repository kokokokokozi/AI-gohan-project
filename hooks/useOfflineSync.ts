import { useCallback, useEffect, useState } from 'react';
import { buyListService } from '../services/firebaseService';
import { offlineService } from '../services/offlineService';
import { BuyListItem } from '../types';

export const useOfflineSync = () => {
  const [isOnline, setIsOnline] = useState(true);
  const [pendingCount, setPendingCount] = useState(0);
  const [lastSyncTime, setLastSyncTime] = useState<Date | null>(null);

  // ネットワーク状態の監視
  useEffect(() => {
    const unsubscribe = offlineService.addNetworkListener((online) => {
      setIsOnline(online);
      if (online) {
        // オンラインに戻った時、保留中のアクションを同期
        syncPendingActions();
      }
    });

    return unsubscribe;
  }, []);

  // 保留中のアクション数を更新
  useEffect(() => {
    const updatePendingCount = () => {
      setPendingCount(offlineService.getPendingActionsCount());
    };

    updatePendingCount();
    const interval = setInterval(updatePendingCount, 1000);

    return () => clearInterval(interval);
  }, []);

  // 保留中のアクションを同期
  const syncPendingActions = useCallback(async () => {
    try {
      await offlineService.syncPendingActions();
      setPendingCount(offlineService.getPendingActionsCount());
      setLastSyncTime(new Date());
    } catch (error) {
      console.error('同期エラー:', error);
    }
  }, []);

  // オフライン時の買い物リストアイテム追加
  const addItemOffline = useCallback(async (item: Omit<BuyListItem, 'id' | 'createdAt' | 'updatedAt'>) => {
    const newItem: BuyListItem = {
      ...item,
      id: `temp_${Date.now()}`, // 一時ID
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    if (isOnline) {
      try {
        const id = await buyListService.addItem(item);
        return id;
      } catch (error) {
        // オンラインでもエラーの場合はオフライン保存
        await offlineService.saveBuyListItemOffline(newItem);
        return newItem.id;
      }
    } else {
      // オフライン時はローカルに保存
      await offlineService.saveBuyListItemOffline(newItem);
      return newItem.id;
    }
  }, [isOnline]);

  // オフライン時の買い物リストアイテム更新
  const updateItemOffline = useCallback(async (id: string, updates: Partial<BuyListItem>) => {
    if (isOnline) {
      try {
        await buyListService.updateItem(id, updates);
        return;
      } catch (error) {
        // エラーの場合はオフライン処理
        console.log('オンライン更新失敗、オフライン処理に切り替え');
      }
    }

    // オフライン時またはエラー時はローカルに保存
    const offlineData = await offlineService.getOfflineData(`buyListItem_${id}`);
    if (offlineData) {
      const updatedItem = { ...offlineData, ...updates, updatedAt: new Date() };
      await offlineService.saveOfflineData(`buyListItem_${id}`, updatedItem);
    }

    // 同期用のアクションをキューに追加
    await offlineService.queueAction({
      type: 'UPDATE_BUY_LIST_ITEM',
      id,
      data: updates,
      timestamp: Date.now(),
    });
  }, [isOnline]);

  // オフライン時の買い物リストアイテム削除
  const deleteItemOffline = useCallback(async (id: string) => {
    if (isOnline) {
      try {
        await buyListService.deleteItem(id);
        return;
      } catch (error) {
        // エラーの場合はオフライン処理
        console.log('オンライン削除失敗、オフライン処理に切り替え');
      }
    }

    // オフライン時またはエラー時はローカルから削除
    await offlineService.saveOfflineData(`buyListItem_${id}`, null);

    // 同期用のアクションをキューに追加
    await offlineService.queueAction({
      type: 'DELETE_BUY_LIST_ITEM',
      id,
      data: null,
      timestamp: Date.now(),
    });
  }, [isOnline]);

  // オフライン時の買い物リストアイテム取得
  const getItemsOffline = useCallback(async (userId?: string): Promise<BuyListItem[]> => {
    if (isOnline) {
      try {
        return await buyListService.getAllItems(userId);
      } catch (error) {
        // エラーの場合はオフラインデータを使用
        console.log('オンライン取得失敗、オフラインデータを使用');
      }
    }

    // オフライン時またはエラー時はローカルデータを使用
    return await offlineService.getOfflineBuyListItems();
  }, [isOnline]);

  // ネットワーク状態の表示用メッセージ
  const getNetworkStatusMessage = useCallback(() => {
    return offlineService.getOfflineStatusMessage();
  }, []);

  // 手動同期
  const manualSync = useCallback(async () => {
    if (isOnline && pendingCount > 0) {
      await syncPendingActions();
    }
  }, [isOnline, pendingCount, syncPendingActions]);

  return {
    isOnline,
    pendingCount,
    lastSyncTime,
    addItemOffline,
    updateItemOffline,
    deleteItemOffline,
    getItemsOffline,
    getNetworkStatusMessage,
    manualSync,
    syncPendingActions,
  };
};
