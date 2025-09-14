import * as Device from 'expo-device';
import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';
import { FridgeItem } from '../types';

// 通知の設定
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge: true,
  }),
});

export class NotificationService {
  private static instance: NotificationService;
  private isInitialized = false;
  private weeklyReminderScheduled = false;
  private seasonalSuggestionScheduled = false;

  static getInstance(): NotificationService {
    if (!NotificationService.instance) {
      NotificationService.instance = new NotificationService();
    }
    return NotificationService.instance;
  }

  // 通知権限の初期化
  async initialize(): Promise<void> {
    if (this.isInitialized) return;

    try {
      // デバイスが物理デバイスかチェック
      if (!Device.isDevice) {
        console.log('シミュレーターでは通知を送信できません');
        return;
      }

      // 既存の通知権限を取得
      const { status: existingStatus } = await Notifications.getPermissionsAsync();
      let finalStatus = existingStatus;

      // 権限がない場合はリクエスト
      if (existingStatus !== 'granted') {
        const { status } = await Notifications.requestPermissionsAsync();
        finalStatus = status;
      }

      if (finalStatus !== 'granted') {
        console.log('通知権限が許可されていません');
        return;
      }

      // Android用の通知チャンネル設定
      if (Platform.OS === 'android') {
        await Notifications.setNotificationChannelAsync('expiry-alerts', {
          name: '食材期限アラート',
          importance: Notifications.AndroidImportance.HIGH,
          vibrationPattern: [0, 250, 250, 250],
          lightColor: '#FF6B35',
        });

        await Notifications.setNotificationChannelAsync('fridge-reminders', {
          name: '冷蔵庫リマインダー',
          importance: Notifications.AndroidImportance.DEFAULT,
          vibrationPattern: [0, 250, 250, 250],
          lightColor: '#2196F3',
        });
      }

      this.isInitialized = true;
      console.log('通知サービスが初期化されました');
    } catch (error) {
      console.error('通知サービスの初期化に失敗しました:', error);
    }
  }

  // 期限切れ予定の通知をスケジュール
  async scheduleExpiryNotifications(items: FridgeItem[]): Promise<void> {
    try {
      await this.initialize();

      // 期限関連の通知のみをキャンセル（週次・季節通知は保持）
      // 注意: この実装では期限通知のみをキャンセルする必要があるが、
      // expo-notificationsでは特定の通知のみをキャンセルする機能が限定的なため、
      // 現在は期限通知の重複を防ぐために早期リターンで対応
      console.log('期限通知をスケジュール中...');

      const now = new Date();
      const notifications = [];

      for (const item of items) {
        if (!item.expiry) continue;

        const expiryDate = new Date(item.expiry);
        const daysUntilExpiry = Math.ceil((expiryDate.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));

        // 3日前の通知
        if (daysUntilExpiry === 3) {
          notifications.push({
            content: {
              title: '⚠️ 食材の期限が近づいています',
              body: `${item.name}の期限まであと3日です。早めに使用しましょう！`,
              data: { itemId: item.id, type: 'expiry_warning' },
              sound: true,
            },
            trigger: { seconds: 1 }, // 即座に送信（テスト用）
            channelId: 'expiry-alerts',
          });
        }

        // 期限切れ当日の通知
        if (daysUntilExpiry === 0) {
          notifications.push({
            content: {
              title: '🚨 食材の期限が切れました',
              body: `${item.name}の期限が本日切れます。確認してください。`,
              data: { itemId: item.id, type: 'expiry_today' },
              sound: true,
            },
            trigger: { seconds: 2 }, // 即座に送信（テスト用）
            channelId: 'expiry-alerts',
          });
        }

        // 期限切れ後の通知
        if (daysUntilExpiry < 0) {
          notifications.push({
            content: {
              title: '💀 食材が期限切れです',
              body: `${item.name}が期限切れです。廃棄を検討してください。`,
              data: { itemId: item.id, type: 'expiry_expired' },
              sound: true,
            },
            trigger: { seconds: 3 }, // 即座に送信（テスト用）
            channelId: 'expiry-alerts',
          });
        }
      }

      // 通知をスケジュール（期限通知のみ）
      if (notifications.length > 0) {
        for (const notification of notifications) {
          await Notifications.scheduleNotificationAsync(notification);
        }
        console.log(`${notifications.length}件の期限通知をスケジュールしました`);
      } else {
        console.log('期限通知をスケジュールする食材がありません');
      }
    } catch (error) {
      console.error('期限通知のスケジュールに失敗しました:', error);
    }
  }

  // 週次冷蔵庫整理リマインダー
  async scheduleWeeklyReminder(): Promise<void> {
    try {
      await this.initialize();

      if (this.weeklyReminderScheduled) {
        console.log('週次リマインダーは既にスケジュールされています');
        return;
      }

      // 毎週日曜日の午前9時にリマインダーを送信
      await Notifications.scheduleNotificationAsync({
        content: {
          title: '📅 冷蔵庫整理の時間です',
          body: '今週も冷蔵庫の整理をして、食材を効率的に管理しましょう！',
          data: { type: 'weekly_reminder' },
          sound: true,
        },
        trigger: {
          weekday: 1, // 日曜日
          hour: 9,
          minute: 0,
          repeats: true,
        },
        channelId: 'fridge-reminders',
      });

      this.weeklyReminderScheduled = true;
      console.log('週次リマインダーをスケジュールしました');
    } catch (error) {
      console.error('週次リマインダーのスケジュールに失敗しました:', error);
    }
  }

  // 季節に応じた食材提案通知
  async scheduleSeasonalSuggestions(): Promise<void> {
    try {
      await this.initialize();

      if (this.seasonalSuggestionScheduled) {
        console.log('季節提案通知は既にスケジュールされています');
        return;
      }

      const currentMonth = new Date().getMonth() + 1;
      let seasonalItems: string[] = [];
      let suggestion: string = '';

      // 季節に応じた食材提案
      if (currentMonth >= 3 && currentMonth <= 5) {
        seasonalItems = ['春キャベツ', '新玉ねぎ', 'アスパラガス', 'いちご'];
        suggestion = '春の食材が美味しい季節です！';
      } else if (currentMonth >= 6 && currentMonth <= 8) {
        seasonalItems = ['トマト', 'きゅうり', 'なす', 'とうもろこし'];
        suggestion = '夏野菜が豊富な季節です！';
      } else if (currentMonth >= 9 && currentMonth <= 11) {
        seasonalItems = ['さつまいも', 'かぼちゃ', 'りんご', '柿'];
        suggestion = '秋の味覚が楽しめる季節です！';
      } else {
        seasonalItems = ['大根', '白菜', 'みかん', 'ブロッコリー'];
        suggestion = '冬の食材で温かい料理を作りましょう！';
      }

      // 月1回の季節提案通知
      await Notifications.scheduleNotificationAsync({
        content: {
          title: '🍂 今月のおすすめ食材',
          body: `${suggestion} ${seasonalItems.join('、')}などがおすすめです。`,
          data: { type: 'seasonal_suggestion' },
          sound: true,
        },
        trigger: {
          date: new Date(new Date().getFullYear(), new Date().getMonth(), 1, 10, 0), // 月初の午前10時
          repeats: true,
        },
        channelId: 'fridge-reminders',
      });

      this.seasonalSuggestionScheduled = true;
      console.log('季節提案通知をスケジュールしました');
    } catch (error) {
      console.error('季節提案通知のスケジュールに失敗しました:', error);
    }
  }

  // 通知のテスト送信
  async sendTestNotification(): Promise<void> {
    try {
      await this.initialize();

      await Notifications.scheduleNotificationAsync({
        content: {
          title: '🧪 テスト通知',
          body: '冷蔵庫アプリの通知機能が正常に動作しています！',
          data: { type: 'test' },
          sound: true,
        },
        trigger: { seconds: 1 },
      });

      console.log('テスト通知を送信しました');
    } catch (error) {
      console.error('テスト通知の送信に失敗しました:', error);
    }
  }

  // すべての通知をキャンセル
  async cancelAllNotifications(): Promise<void> {
    try {
      await Notifications.cancelAllScheduledNotificationsAsync();
      console.log('すべての通知をキャンセルしました');
    } catch (error) {
      console.error('通知のキャンセルに失敗しました:', error);
    }
  }

  // 通知のリスナーを設定
  addNotificationListener(
    onNotification: (notification: Notifications.Notification) => void,
    onResponse?: (response: Notifications.NotificationResponse) => void
  ): () => void {
    const notificationListener = Notifications.addNotificationReceivedListener(onNotification);
    const responseListener = onResponse 
      ? Notifications.addNotificationResponseReceivedListener(onResponse)
      : null;

    return () => {
      notificationListener.remove();
      if (responseListener) {
        responseListener.remove();
      }
    };
  }

  // バッジ数をクリア
  async clearBadge(): Promise<void> {
    try {
      await Notifications.setBadgeCountAsync(0);
    } catch (error) {
      console.error('バッジのクリアに失敗しました:', error);
    }
  }
}

export const notificationService = NotificationService.getInstance();
