import { AppColors } from '@/constants/Colors';
import { useBuyListData } from '@/hooks/useFirebaseData';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { CameraView, useCameraPermissions } from 'expo-camera';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Alert, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

// 簡易的な商品データベース（実際のアプリでは外部APIを使用）
const productDatabase: Record<string, { name: string; category: string; amount?: string }> = {
  '4901234567890': { name: '牛乳', category: '卵・乳製品', amount: '1L' },
  '4901234567891': { name: 'パン', category: '主食', amount: '1斤' },
  '4901234567892': { name: '卵', category: '卵・乳製品', amount: '10個入り' },
  '4901234567893': { name: 'バター', category: '卵・乳製品', amount: '200g' },
  '4901234567894': { name: 'チーズ', category: '卵・乳製品', amount: '100g' },
  '4901234567895': { name: '米', category: '主食', amount: '5kg' },
  '4901234567896': { name: 'うどん', category: '主食', amount: '3玉' },
  '4901234567897': { name: 'パスタ', category: '主食', amount: '500g' },
  '4901234567898': { name: 'トマト', category: '野菜', amount: '3個' },
  '4901234567899': { name: '玉ねぎ', category: '野菜', amount: '3個' },
  '4901234567800': { name: 'にんじん', category: '野菜', amount: '3本' },
  '4901234567801': { name: 'じゃがいも', category: '野菜', amount: '5個' },
  '4901234567802': { name: '豚肉', category: '肉類', amount: '300g' },
  '4901234567803': { name: '牛肉', category: '肉類', amount: '200g' },
  '4901234567804': { name: '鶏肉', category: '肉類', amount: '500g' },
  '4901234567805': { name: '鮭', category: '魚介類', amount: '2切れ' },
  '4901234567806': { name: 'マグロ', category: '魚介類', amount: '1パック' },
  '4901234567807': { name: '醤油', category: '調味料', amount: '500ml' },
  '4901234567808': { name: '味噌', category: '調味料', amount: '500g' },
  '4901234567809': { name: '塩', category: '調味料', amount: '500g' },
};

export default function BarcodeScannerScreen() {
  const router = useRouter();
  const { addItem } = useBuyListData();
  const [permission, requestPermission] = useCameraPermissions();
  const [scanned, setScanned] = useState(false);
  const [isScanning, setIsScanning] = useState(true);

  if (!permission) {
    return <View style={styles.container} />;
  }

  if (!permission.granted) {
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
            <Text style={styles.headerTitle}>バーコードスキャン</Text>
            <View style={styles.headerRight} />
          </View>
        </LinearGradient>

        <View style={styles.permissionContainer}>
          <MaterialCommunityIcons name="camera-off" size={64} color={AppColors.text.secondary} />
          <Text style={styles.permissionTitle}>カメラの許可が必要です</Text>
          <Text style={styles.permissionText}>
            バーコードをスキャンするためにカメラへのアクセスを許可してください
          </Text>
          <TouchableOpacity 
            style={styles.permissionButton} 
            onPress={requestPermission}
            accessible={true}
            accessibilityLabel="カメラを許可"
            accessibilityHint="タップしてカメラへのアクセスを許可します"
            accessibilityRole="button"
          >
            <Text style={styles.permissionButtonText}>カメラを許可</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  const handleBarCodeScanned = async ({ type, data }: { type: string; data: string }) => {
    if (scanned) return;
    
    setScanned(true);
    setIsScanning(false);

    // 商品データベースから商品情報を取得
    const product = productDatabase[data];
    
    if (product) {
      try {
        await addItem({
          name: product.name,
          category: product.category,
          amount: product.amount || '',
          checked: false,
          priority: 'medium',
          memo: '',
        });
        
        Alert.alert(
          '商品を追加しました',
          `${product.name} を買い物リストに追加しました。`,
          [
            {
              text: 'OK',
              onPress: () => {
                setScanned(false);
                setIsScanning(true);
              }
            }
          ]
        );
      } catch (error) {
        Alert.alert('エラー', '商品の追加に失敗しました');
        setScanned(false);
        setIsScanning(true);
      }
    } else {
      Alert.alert(
        '商品が見つかりません',
        `バーコード: ${data}\nこの商品はデータベースに登録されていません。`,
        [
          {
            text: '手動で追加',
            onPress: () => {
              // 手動追加画面に遷移（バーコード情報を渡す）
              router.push({
                pathname: '/buy_list/edit',
                params: { barcode: data }
              } as any);
            }
          },
          {
            text: '再スキャン',
            onPress: () => {
              setScanned(false);
              setIsScanning(true);
            }
          }
        ]
      );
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
          <Text style={styles.headerTitle}>バーコードスキャン</Text>
          <TouchableOpacity
            onPress={() => {
              setScanned(false);
              setIsScanning(!isScanning);
            }}
            style={styles.toggleButton}
            accessible={true}
            accessibilityLabel={isScanning ? "スキャンを一時停止" : "スキャンを再開"}
            accessibilityHint="タップしてバーコードスキャンを開始または停止します"
            accessibilityRole="button"
          >
            <MaterialCommunityIcons
              name={isScanning ? 'pause' : 'play'}
              size={24}
              color={AppColors.status.success}
            />
          </TouchableOpacity>
        </View>
      </LinearGradient>

      <View style={styles.cameraContainer}>
        <CameraView
          style={styles.camera}
          facing="back"
          onBarcodeScanned={scanned ? undefined : handleBarCodeScanned}
          barcodeScannerSettings={{
            barcodeTypes: ['qr', 'pdf417', 'upc_e', 'upc_a', 'ean13', 'ean8', 'code128', 'code39'],
          }}
        >
          <View style={styles.scanOverlay}>
            <View style={styles.scanFrame}>
              <View style={[styles.corner, styles.topLeft]} />
              <View style={[styles.corner, styles.topRight]} />
              <View style={[styles.corner, styles.bottomLeft]} />
              <View style={[styles.corner, styles.bottomRight]} />
            </View>
            <Text style={styles.scanInstruction}>
              バーコードを枠内に合わせてください
            </Text>
          </View>
        </CameraView>
      </View>

      <View style={styles.bottomContainer}>
        <TouchableOpacity
          style={styles.manualAddButton}
          onPress={() => router.push('/buy_list/edit' as any)}
          accessible={true}
          accessibilityLabel="手動で追加"
          accessibilityHint="タップして食材を手動で買い物リストに追加します"
          accessibilityRole="button"
        >
          <MaterialCommunityIcons name="plus" size={20} color={AppColors.status.success} />
          <Text style={styles.manualAddButtonText}>手動で追加</Text>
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
  headerTitle: {
    fontSize: 18,
    color: AppColors.text.primary,
    fontFamily: 'NotoSansJP-Bold',
  },
  toggleButton: {
    padding: 4,
  },
  headerRight: {
    width: 32,
  },
  cameraContainer: {
    flex: 1,
    margin: 20,
    borderRadius: 16,
    overflow: 'hidden',
  },
  camera: {
    flex: 1,
  },
  scanOverlay: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(0, 0, 0, 0.3)',
  },
  scanFrame: {
    width: 250,
    height: 150,
    position: 'relative',
  },
  corner: {
    position: 'absolute',
    width: 20,
    height: 20,
    borderColor: AppColors.status.success,
    borderWidth: 3,
  },
  topLeft: {
    top: 0,
    left: 0,
    borderRightWidth: 0,
    borderBottomWidth: 0,
  },
  topRight: {
    top: 0,
    right: 0,
    borderLeftWidth: 0,
    borderBottomWidth: 0,
  },
  bottomLeft: {
    bottom: 0,
    left: 0,
    borderRightWidth: 0,
    borderTopWidth: 0,
  },
  bottomRight: {
    bottom: 0,
    right: 0,
    borderLeftWidth: 0,
    borderTopWidth: 0,
  },
  scanInstruction: {
    color: '#fff',
    fontSize: 16,
    fontFamily: 'NotoSansJP-Medium',
    marginTop: 40,
    textAlign: 'center',
  },
  bottomContainer: {
    padding: 20,
    backgroundColor: AppColors.surface,
    borderTopWidth: 1,
    borderTopColor: '#F0F0F0',
  },
  manualAddButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: AppColors.background,
    borderRadius: 12,
    paddingVertical: 12,
    paddingHorizontal: 20,
    gap: 8,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  manualAddButtonText: {
    color: AppColors.status.success,
    fontSize: 16,
    fontFamily: 'NotoSansJP-Bold',
  },
  permissionContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 40,
  },
  permissionTitle: {
    fontSize: 20,
    fontFamily: 'NotoSansJP-Bold',
    color: AppColors.text.primary,
    marginTop: 20,
    marginBottom: 12,
  },
  permissionText: {
    fontSize: 16,
    fontFamily: 'NotoSansJP-Regular',
    color: AppColors.text.secondary,
    textAlign: 'center',
    lineHeight: 24,
    marginBottom: 32,
  },
  permissionButton: {
    backgroundColor: AppColors.status.success,
    borderRadius: 12,
    paddingVertical: 14,
    paddingHorizontal: 32,
  },
  permissionButtonText: {
    color: '#fff',
    fontSize: 16,
    fontFamily: 'NotoSansJP-Bold',
  },
});
