import { AppColors } from '@/constants/Colors';
import { useFridgeData } from '@/hooks/useFirebaseData';
import { aiIngredientService, IngredientRecognitionResult } from '@/services/aiIngredientService';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { CameraType, CameraView, useCameraPermissions } from 'expo-camera';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import { useRef, useState } from 'react';
import { Alert, Animated, Dimensions, Image, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

const { width, height } = Dimensions.get('window');

export default function AIRecognitionScreen() {
  const router = useRouter();
  const { addItem } = useFridgeData();
  const [permission, requestPermission] = useCameraPermissions();
  const [isScanning, setIsScanning] = useState(false);
  const [capturedImage, setCapturedImage] = useState<string | null>(null);
  const [recognitionResults, setRecognitionResults] = useState<IngredientRecognitionResult[]>([]);
  const [isProcessing, setIsProcessing] = useState(false);
  const [facing, setFacing] = useState<CameraType>('back');
  const cameraRef = useRef<CameraView>(null);
  const fadeAnim = useRef(new Animated.Value(1)).current;

  // カメラの権限チェック
  if (!permission) {
    return <View />;
  }

  if (!permission.granted) {
    return (
      <View style={styles.permissionContainer}>
        <Text style={styles.permissionText}>カメラのアクセス許可が必要です</Text>
        <TouchableOpacity style={styles.permissionButton} onPress={requestPermission}>
          <Text style={styles.permissionButtonText}>許可する</Text>
        </TouchableOpacity>
      </View>
    );
  }

  // カメラ撮影
  const takePicture = async () => {
    if (!cameraRef.current) return;

    setIsScanning(true);
    try {
      const photo = await cameraRef.current.takePictureAsync({
        quality: 0.8,
        base64: false,
      });
      
      setCapturedImage(photo.uri);
      await processImage(photo.uri);
    } catch (error) {
      console.error('写真撮影エラー:', error);
      Alert.alert('エラー', '写真の撮影に失敗しました');
    } finally {
      setIsScanning(false);
    }
  };

  // 画像処理
  const processImage = async (imageUri: string) => {
    setIsProcessing(true);
    try {
      const results = await aiIngredientService.recognizeFromImage(imageUri);
      setRecognitionResults(results);
      
      // フェードアニメーション
      Animated.sequence([
        Animated.timing(fadeAnim, {
          toValue: 0.5,
          duration: 500,
          useNativeDriver: true,
        }),
        Animated.timing(fadeAnim, {
          toValue: 1,
          duration: 500,
          useNativeDriver: true,
        }),
      ]).start();
    } catch (error) {
      console.error('画像処理エラー:', error);
      Alert.alert('エラー', '食材の認識に失敗しました');
    } finally {
      setIsProcessing(false);
    }
  };

  // 食材を冷蔵庫に追加
  const addToFridge = async (result: IngredientRecognitionResult) => {
    try {
      const itemData = {
        name: result.name,
        category: result.category,
        expiry: result.estimatedExpiry?.toISOString().split('T')[0],
        location: result.suggestedStorage,
        amount: '1',
        unit: '個'
      };

      await addItem(itemData);
      Alert.alert('成功', `${result.name}を冷蔵庫に追加しました`);
      
      // 結果から削除
      setRecognitionResults(prev => prev.filter(r => r !== result));
    } catch (error) {
      console.error('食材追加エラー:', error);
      Alert.alert('エラー', '食材の追加に失敗しました');
    }
  };

  // 再撮影
  const retakePicture = () => {
    setCapturedImage(null);
    setRecognitionResults([]);
  };

  // カメラ画面
  if (!capturedImage) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.header}>
          <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
            <MaterialCommunityIcons name="arrow-left" size={24} color="#fff" />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>AI食材認識</Text>
          <TouchableOpacity 
            onPress={() => setFacing(current => current === 'back' ? 'front' : 'back')}
            style={styles.flipButton}
          >
            <MaterialCommunityIcons name="camera-flip" size={24} color="#fff" />
          </TouchableOpacity>
        </View>

        <View style={styles.cameraContainer}>
          <CameraView
            ref={cameraRef}
            style={styles.camera}
            facing={facing}
          >
            <View style={styles.overlay}>
              <View style={styles.scanFrame}>
                <View style={styles.corner} />
                <View style={[styles.corner, styles.topRight]} />
                <View style={[styles.corner, styles.bottomLeft]} />
                <View style={[styles.corner, styles.bottomRight]} />
              </View>
              <Text style={styles.instructionText}>
                食材をフレーム内に配置してください
              </Text>
            </View>
          </CameraView>
        </View>

        <View style={styles.bottomContainer}>
          <TouchableOpacity
            style={[styles.captureButton, isScanning && styles.captureButtonDisabled]}
            onPress={takePicture}
            disabled={isScanning}
          >
            <LinearGradient
              colors={isScanning ? ['#B0BEC5', '#CFD8DC'] : [AppColors.status.success, '#66BB6A']}
              style={styles.captureButtonGradient}
            >
              <MaterialCommunityIcons 
                name={isScanning ? "loading" : "camera"} 
                size={32} 
                color="#fff" 
              />
            </LinearGradient>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  // 結果画面
  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={retakePicture} style={styles.backButton}>
          <MaterialCommunityIcons name="arrow-left" size={24} color="#fff" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>認識結果</Text>
        <View style={styles.headerRight} />
      </View>

      <ScrollView style={styles.scrollView}>
        <View style={styles.imageContainer}>
          <Image source={{ uri: capturedImage }} style={styles.capturedImage} />
          {isProcessing && (
            <View style={styles.processingOverlay}>
              <Animated.View style={[styles.processingIndicator, { opacity: fadeAnim }]}>
                <MaterialCommunityIcons name="loading" size={32} color="#fff" />
                <Text style={styles.processingText}>認識中...</Text>
              </Animated.View>
            </View>
          )}
        </View>

        <View style={styles.resultsContainer}>
          {recognitionResults.length > 0 ? (
            <>
              <Text style={styles.resultsTitle}>認識された食材</Text>
              {recognitionResults.map((result, index) => (
                <View key={index} style={styles.resultCard}>
                  <View style={styles.resultHeader}>
                    <View style={styles.resultInfo}>
                      <Text style={styles.resultName}>{result.name}</Text>
                      <Text style={styles.resultCategory}>{result.category}</Text>
                      <Text style={styles.resultConfidence}>
                        信頼度: {Math.round(result.confidence * 100)}%
                      </Text>
                    </View>
                    <TouchableOpacity
                      style={styles.addButton}
                      onPress={() => addToFridge(result)}
                    >
                      <MaterialCommunityIcons name="plus" size={20} color="#fff" />
                    </TouchableOpacity>
                  </View>

                  {result.estimatedExpiry && (
                    <View style={styles.resultDetail}>
                      <MaterialCommunityIcons name="calendar" size={16} color={AppColors.text.secondary} />
                      <Text style={styles.resultDetailText}>
                        推定期限: {result.estimatedExpiry.toLocaleDateString('ja-JP')}
                      </Text>
                    </View>
                  )}

                  {result.nutritionalInfo && (
                    <View style={styles.nutritionContainer}>
                      <Text style={styles.nutritionTitle}>栄養情報（100gあたり）</Text>
                      <View style={styles.nutritionGrid}>
                        <View style={styles.nutritionItem}>
                          <Text style={styles.nutritionValue}>{result.nutritionalInfo.calories}</Text>
                          <Text style={styles.nutritionLabel}>kcal</Text>
                        </View>
                        <View style={styles.nutritionItem}>
                          <Text style={styles.nutritionValue}>{result.nutritionalInfo.protein}g</Text>
                          <Text style={styles.nutritionLabel}>たんぱく質</Text>
                        </View>
                        <View style={styles.nutritionItem}>
                          <Text style={styles.nutritionValue}>{result.nutritionalInfo.carbs}g</Text>
                          <Text style={styles.nutritionLabel}>炭水化物</Text>
                        </View>
                        <View style={styles.nutritionItem}>
                          <Text style={styles.nutritionValue}>{result.nutritionalInfo.fat}g</Text>
                          <Text style={styles.nutritionLabel}>脂質</Text>
                        </View>
                      </View>
                    </View>
                  )}

                  {result.tips && result.tips.length > 0 && (
                    <View style={styles.tipsContainer}>
                      <Text style={styles.tipsTitle}>保存のコツ</Text>
                      {result.tips.map((tip, tipIndex) => (
                        <Text key={tipIndex} style={styles.tipText}>• {tip}</Text>
                      ))}
                    </View>
                  )}
                </View>
              ))}
            </>
          ) : (
            <View style={styles.noResultsContainer}>
              <MaterialCommunityIcons name="food-off" size={48} color="#B0BEC5" />
              <Text style={styles.noResultsTitle}>食材が認識されませんでした</Text>
              <Text style={styles.noResultsSubtitle}>
                もう一度撮影するか、手動で食材を追加してください
              </Text>
              <TouchableOpacity style={styles.retakeButton} onPress={retakePicture}>
                <Text style={styles.retakeButtonText}>再撮影</Text>
              </TouchableOpacity>
            </View>
          )}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#000',
  },
  permissionContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: AppColors.background,
    padding: 20,
  },
  permissionText: {
    fontSize: 18,
    fontFamily: 'NotoSansJP-Medium',
    color: AppColors.text.primary,
    textAlign: 'center',
    marginBottom: 20,
  },
  permissionButton: {
    backgroundColor: AppColors.status.success,
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 12,
  },
  permissionButtonText: {
    color: '#fff',
    fontSize: 16,
    fontFamily: 'NotoSansJP-Bold',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 12,
    backgroundColor: 'rgba(0,0,0,0.7)',
  },
  headerTitle: {
    fontSize: 18,
    fontFamily: 'NotoSansJP-Bold',
    color: '#fff',
  },
  backButton: {
    padding: 8,
  },
  flipButton: {
    padding: 8,
  },
  headerRight: {
    width: 40,
  },
  cameraContainer: {
    flex: 1,
  },
  camera: {
    flex: 1,
  },
  overlay: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  scanFrame: {
    width: width * 0.8,
    height: width * 0.8,
    position: 'relative',
  },
  corner: {
    position: 'absolute',
    width: 30,
    height: 30,
    borderLeftWidth: 3,
    borderTopWidth: 3,
    borderColor: AppColors.status.success,
    top: 0,
    left: 0,
  },
  topRight: {
    top: 0,
    right: 0,
    left: 'auto',
    borderLeftWidth: 0,
    borderRightWidth: 3,
  },
  bottomLeft: {
    top: 'auto',
    bottom: 0,
    borderTopWidth: 0,
    borderBottomWidth: 3,
  },
  bottomRight: {
    top: 'auto',
    right: 0,
    left: 'auto',
    bottom: 0,
    borderLeftWidth: 0,
    borderTopWidth: 0,
    borderRightWidth: 3,
    borderBottomWidth: 3,
  },
  instructionText: {
    color: '#fff',
    fontSize: 16,
    fontFamily: 'NotoSansJP-Medium',
    textAlign: 'center',
    marginTop: 40,
    backgroundColor: 'rgba(0,0,0,0.5)',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 8,
  },
  bottomContainer: {
    paddingVertical: 20,
    alignItems: 'center',
    backgroundColor: 'rgba(0,0,0,0.7)',
  },
  captureButton: {
    width: 80,
    height: 80,
    borderRadius: 40,
    overflow: 'hidden',
  },
  captureButtonDisabled: {
    opacity: 0.6,
  },
  captureButtonGradient: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  scrollView: {
    flex: 1,
    backgroundColor: AppColors.background,
  },
  imageContainer: {
    position: 'relative',
  },
  capturedImage: {
    width: width,
    height: width * 0.75,
    resizeMode: 'cover',
  },
  processingOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0,0,0,0.7)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  processingIndicator: {
    alignItems: 'center',
  },
  processingText: {
    color: '#fff',
    fontSize: 16,
    fontFamily: 'NotoSansJP-Medium',
    marginTop: 8,
  },
  resultsContainer: {
    padding: 20,
  },
  resultsTitle: {
    fontSize: 20,
    fontFamily: 'NotoSansJP-Bold',
    color: AppColors.text.primary,
    marginBottom: 16,
  },
  resultCard: {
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
  resultHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 12,
  },
  resultInfo: {
    flex: 1,
  },
  resultName: {
    fontSize: 18,
    fontFamily: 'NotoSansJP-Bold',
    color: AppColors.text.primary,
    marginBottom: 4,
  },
  resultCategory: {
    fontSize: 14,
    fontFamily: 'NotoSansJP-Medium',
    color: AppColors.status.success,
    marginBottom: 4,
  },
  resultConfidence: {
    fontSize: 12,
    fontFamily: 'NotoSansJP-Regular',
    color: AppColors.text.secondary,
  },
  addButton: {
    backgroundColor: AppColors.status.success,
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
  },
  resultDetail: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  resultDetailText: {
    fontSize: 14,
    fontFamily: 'NotoSansJP-Regular',
    color: AppColors.text.secondary,
    marginLeft: 8,
  },
  nutritionContainer: {
    marginBottom: 12,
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
    fontSize: 12,
    fontFamily: 'NotoSansJP-Regular',
    color: AppColors.text.secondary,
    marginTop: 2,
  },
  tipsContainer: {
    marginTop: 8,
  },
  tipsTitle: {
    fontSize: 14,
    fontFamily: 'NotoSansJP-Bold',
    color: AppColors.text.primary,
    marginBottom: 6,
  },
  tipText: {
    fontSize: 13,
    fontFamily: 'NotoSansJP-Regular',
    color: AppColors.text.secondary,
    lineHeight: 18,
  },
  noResultsContainer: {
    alignItems: 'center',
    paddingVertical: 40,
  },
  noResultsTitle: {
    fontSize: 18,
    fontFamily: 'NotoSansJP-Bold',
    color: AppColors.text.primary,
    marginTop: 16,
    marginBottom: 8,
  },
  noResultsSubtitle: {
    fontSize: 14,
    fontFamily: 'NotoSansJP-Regular',
    color: AppColors.text.secondary,
    textAlign: 'center',
    lineHeight: 20,
    marginBottom: 20,
  },
  retakeButton: {
    backgroundColor: AppColors.status.success,
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 12,
  },
  retakeButtonText: {
    color: '#fff',
    fontSize: 16,
    fontFamily: 'NotoSansJP-Bold',
  },
});
