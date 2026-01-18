import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, Pressable, Linking } from 'react-native';
import { useRouter } from 'expo-router';
import { CameraView, Camera } from 'expo-camera';
import * as ImagePicker from 'expo-image-picker';
import Ionicons from '@expo/vector-icons/Ionicons';
import Animated, {
    useSharedValue,
    useAnimatedStyle,
    withRepeat,
    withTiming,
    Easing,
} from 'react-native-reanimated';
import { colors, spacing, typography, borderRadius } from '../constants/theme';
import { CustomAlertModal } from '../components/CustomAlertModal';
import { GradientBorderView } from '../components/GradientBorderView';
import { gradients } from '../constants/theme';


export default function ScanQRPage() {
    const router = useRouter();
    const [hasPermission, setHasPermission] = useState<boolean | null>(null);
    const [scanned, setScanned] = useState(false);
    const [flashEnabled, setFlashEnabled] = useState(false);
    const [alertConfig, setAlertConfig] = useState<{
        visible: boolean;
        title: string;
        message: string;
        type: 'default' | 'destructive' | 'success';
        confirmText?: string;
        cancelText?: string;
        onConfirm?: () => void;
        onCancel?: () => void;
    }>({
        visible: false,
        title: '',
        message: '',
        type: 'default'
    });

    const showAlert = (
        title: string,
        message: string,
        type: 'default' | 'destructive' | 'success' = 'default',
        options?: { confirmText?: string; cancelText?: string; onConfirm?: () => void; onCancel?: () => void }
    ) => {
        setAlertConfig({
            visible: true,
            title,
            message,
            type,
            confirmText: options?.confirmText,
            cancelText: options?.cancelText,
            onConfirm: options?.onConfirm,
            onCancel: options?.onCancel
        });
    };

    const hideAlert = () => {
        setAlertConfig(prev => ({ ...prev, visible: false }));
    };

    // Scanning animation
    const scanLinePosition = useSharedValue(0);

    useEffect(() => {
        const getCameraPermissions = async () => {
            const { status } = await Camera.requestCameraPermissionsAsync();
            setHasPermission(status === 'granted');
        };

        getCameraPermissions();
    }, []);

    useEffect(() => {
        // Animate scanning line (top to bottom, then bottom to top)
        if (!scanned) {
            scanLinePosition.value = withRepeat(
                withTiming(1, {
                    duration: 2000,
                    easing: Easing.linear,
                }),
                -1,
                true  // Reverse direction for back-and-forth effect
            );
        } else {
            scanLinePosition.value = 0;
        }
    }, [scanned]);

    const scanLineStyle = useAnimatedStyle(() => {
        return {
            transform: [
                {
                    translateY: scanLinePosition.value * 280, // 280 is the frame height
                },
            ],
        };
    });

    const handleBarCodeScanned = ({ type, data }: { type: string; data: string }) => {
        setScanned(true);

        // Handle both custom deep links and web URLs
        if (data.startsWith('savesafe://') || data.includes('safelyfinance.app')) {
            handleQRData(data);
        } else {
            showAlert(
                'QR Code Terdeteksi',
                `Data: ${data}`,
                'default',
                {
                    confirmText: 'OK',
                    cancelText: 'Scan Lagi',
                    onConfirm: () => { hideAlert(); router.back(); },
                    onCancel: () => { hideAlert(); setScanned(false); }
                }
            );
        }
    };

    const handleQRData = (url: string) => {
        if (url.includes('/user/')) {
            const userId = url.split('/user/')[1].split('?')[0]; // Handle potential query params
            showAlert(
                'Lihat Profil',
                `Buka profil pengguna ini?`,
                'default',
                {
                    confirmText: 'Buka',
                    cancelText: 'Batal',
                    onConfirm: () => {
                        hideAlert();
                        router.push(`/user/${userId}`);
                    },
                    onCancel: () => { hideAlert(); setScanned(false); }
                }
            );
        } else if (url.includes('/group/join/')) {
            const groupId = url.split('/group/join/')[1].split('?')[0];
            showAlert(
                'Bergabung ke Grup',
                `Bergabung dengan grup ini?`,
                'default',
                {
                    confirmText: 'Gabung',
                    cancelText: 'Batal',
                    onConfirm: () => {
                        hideAlert();
                        router.push(`/group/${groupId}`);
                    },
                    onCancel: () => { hideAlert(); setScanned(false); }
                }
            );
        } else if (url.includes('/group/')) {
            // Direct group link
            const groupId = url.split('/group/')[1].split('?')[0];
            hideAlert();
            router.push(`/group/${groupId}`);
        } else {
            showAlert('QR Code', 'Format tidak dikenali', 'destructive', {
                confirmText: 'OK',
                onConfirm: () => { hideAlert(); setScanned(false); }
            });
        }
    };

    const pickImage = async () => {
        // Request permission
        const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();

        if (status !== 'granted') {
            showAlert(
                'Izin Diperlukan',
                'Mohon berikan akses ke galeri foto',
                'destructive',
                {
                    confirmText: 'Pengaturan',
                    cancelText: 'Batal',
                    onConfirm: () => { hideAlert(); Linking.openSettings(); },
                    onCancel: () => hideAlert()
                }
            );
            return;
        }

        // Pick image
        const result = await ImagePicker.launchImageLibraryAsync({
            mediaTypes: ImagePicker.MediaTypeOptions.Images,
            allowsEditing: false,
            quality: 1,
        });

        if (!result.canceled && result.assets[0]) {
            try {
                // Use expo-camera's scanFromURLAsync to scan QR from image
                const scannedBarcodes = await Camera.scanFromURLAsync(result.assets[0].uri, ['qr']);

                if (scannedBarcodes && scannedBarcodes.length > 0) {
                    const qrData = scannedBarcodes[0].data;

                    if (qrData.startsWith('savesafe://') || qrData.includes('safelyfinance.app')) {
                        handleQRData(qrData);
                    } else {
                        showAlert(
                            'QR Code Terdeteksi',
                            `Data: ${qrData}`,
                            'default',
                            {
                                confirmText: 'OK',
                                onConfirm: () => { hideAlert(); }
                            }
                        );
                    }
                } else {
                    showAlert(
                        'Tidak Ditemukan',
                        'Tidak ada QR code yang terdeteksi pada gambar ini',
                        'destructive',
                        { confirmText: 'OK', onConfirm: () => hideAlert() }
                    );
                }
            } catch (error) {
                console.error('Error scanning QR from image:', error);
                showAlert(
                    'Error',
                    'Gagal memindai QR code dari gambar',
                    'destructive',
                    { confirmText: 'OK', onConfirm: () => hideAlert() }
                );
            }
        }
    };

    const toggleFlash = () => {
        setFlashEnabled(!flashEnabled);
    };

    if (hasPermission === null) {
        return (
            <View style={styles.container}>

                <View style={styles.centerContent}>
                    <Text style={styles.loadingText}>Meminta izin kamera...</Text>
                </View>
            </View>
        );
    }

    if (hasPermission === false) {
        return (
            <View style={styles.container}>

                <View style={styles.centerContent}>
                    <Ionicons name="videocam-off" size={64} color={colors.neutral.gray400} />
                    <Text style={styles.noPermissionText}>Akses kamera ditolak</Text>
                    <Text style={styles.noPermissionSubtext}>
                        Mohon berikan izin kamera di pengaturan aplikasi
                    </Text>
                    <GradientBorderView
                        borderWidth={1.0}
                        style={{ backgroundColor: colors.primary.purple }}
                    >
                        <Pressable
                            style={styles.settingsButton}
                            onPress={() => Linking.openSettings()}
                        >
                            <Text style={styles.settingsButtonText}>Buka Pengaturan</Text>
                        </Pressable>
                    </GradientBorderView>
                </View>
            </View>
        );
    }

    return (
        <View style={styles.container}>


            <View style={styles.cameraContainer}>
                <CameraView
                    style={styles.camera}
                    facing="back"
                    enableTorch={flashEnabled}
                    onBarcodeScanned={scanned ? undefined : handleBarCodeScanned}
                    barcodeScannerSettings={{
                        barcodeTypes: ['qr'],
                    }}
                />

                {/* Scan frame overlay */}
                <View style={styles.overlay}>
                    <View style={styles.overlayTop} />
                    <View style={styles.overlayCenter}>
                        <View style={styles.overlaySide} />
                        <View style={styles.focusFrame}>
                            <View style={[styles.corner, styles.cornerTL]} />
                            <View style={[styles.corner, styles.cornerTR]} />
                            <View style={[styles.corner, styles.cornerBL]} />
                            <View style={[styles.corner, styles.cornerBR]} />

                            {/* Animated scanning line */}
                            {!scanned && (
                                <Animated.View style={[styles.scanLine, scanLineStyle]} />
                            )}
                        </View>
                        <View style={styles.overlaySide} />
                    </View>
                    <View style={styles.overlayBottom}>
                        <Text style={styles.instruction}>
                            Arahkan kamera ke QR code
                        </Text>

                        {/* Action buttons */}
                        <View style={styles.actionButtons}>
                            <GradientBorderView
                                borderRadius={28}
                                borderWidth={1.0}
                                colors={flashEnabled ? gradients.primary : ['rgba(255,255,255,0.3)', 'rgba(255,255,255,0.3)']}
                                style={{ backgroundColor: flashEnabled ? 'rgba(192, 132, 252, 0.3)' : 'rgba(255, 255, 255, 0.2)' }}
                                containerStyle={styles.actionButton}
                            >
                                <Pressable
                                    onPress={toggleFlash}
                                    style={styles.actionButtonInner}
                                >
                                    <Ionicons
                                        name={flashEnabled ? 'flash' : 'flash-off'}
                                        size={24}
                                        color={flashEnabled ? colors.primary.purple : colors.neutral.white}
                                    />
                                </Pressable>
                            </GradientBorderView>

                            <GradientBorderView
                                borderRadius={28}
                                borderWidth={1.0}
                                colors={['rgba(255,255,255,0.3)', 'rgba(255,255,255,0.3)']}
                                style={{ backgroundColor: 'rgba(255, 255, 255, 0.2)' }}
                                containerStyle={styles.actionButton}
                            >
                                <Pressable
                                    onPress={pickImage}
                                    style={styles.actionButtonInner}
                                >
                                    <Ionicons name="images" size={24} color={colors.neutral.white} />
                                </Pressable>
                            </GradientBorderView>
                        </View>

                        {scanned && (
                            <GradientBorderView
                                borderWidth={1.0}
                                style={{ backgroundColor: colors.primary.purple }}
                            >
                                <Pressable
                                    style={styles.scanAgainButton}
                                    onPress={() => setScanned(false)}
                                >
                                    <Ionicons name="refresh" size={20} color={colors.neutral.white} />
                                    <Text style={styles.scanAgainText}>Scan Lagi</Text>
                                </Pressable>
                            </GradientBorderView>
                        )}
                    </View>
                </View>
            </View>

            {/* Custom Alert Modal */}
            <CustomAlertModal
                visible={alertConfig.visible}
                title={alertConfig.title}
                message={alertConfig.message}
                type={alertConfig.type}
                confirmText={alertConfig.confirmText || 'OK'}
                cancelText={alertConfig.cancelText || ''}
                onConfirm={alertConfig.onConfirm || hideAlert}
                onCancel={alertConfig.onCancel || hideAlert}
            />
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: colors.neutral.gray900,
    },
    centerContent: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        padding: spacing.xl,
    },
    loadingText: {
        fontSize: typography.fontSizes.base,
        color: colors.neutral.white,
    },
    cameraContainer: {
        flex: 1,
        position: 'relative',
    },
    camera: {
        flex: 1,
    },
    overlay: {
        ...StyleSheet.absoluteFillObject,
    },
    overlayTop: {
        flex: 1,
        backgroundColor: 'rgba(0,0,0,0.6)',
    },
    overlayCenter: {
        flexDirection: 'row',
        height: 280,
    },
    overlaySide: {
        flex: 1,
        backgroundColor: 'rgba(0,0,0,0.6)',
    },
    focusFrame: {
        width: 280,
        height: 280,
        position: 'relative',
        overflow: 'hidden',
    },
    overlayBottom: {
        flex: 1.5,
        backgroundColor: 'rgba(0,0,0,0.6)',
        alignItems: 'center',
        paddingTop: 40,
    },
    corner: {
        position: 'absolute',
        width: 30,
        height: 30,
        borderColor: colors.primary.purple,
        borderWidth: 4,
    },
    cornerTL: { top: 0, left: 0, borderBottomWidth: 0, borderRightWidth: 0 },
    cornerTR: { top: 0, right: 0, borderBottomWidth: 0, borderLeftWidth: 0 },
    cornerBL: { bottom: 0, left: 0, borderTopWidth: 0, borderRightWidth: 0 },
    cornerBR: { bottom: 0, right: 0, borderTopWidth: 0, borderLeftWidth: 0 },
    scanLine: {
        position: 'absolute',
        left: 0,
        right: 0,
        height: 2,
        backgroundColor: colors.primary.purple,
        shadowColor: colors.primary.purple,
        shadowOffset: { width: 0, height: 0 },
        shadowOpacity: 0.8,
        shadowRadius: 10,
        elevation: 5,
    },
    instruction: {
        color: colors.neutral.white,
        fontSize: typography.fontSizes.base,
        marginBottom: spacing.lg,
        textAlign: 'center',
        paddingHorizontal: spacing.xl,
    },
    actionButtons: {
        flexDirection: 'row',
        gap: spacing.md,
        marginBottom: spacing.lg,
    },
    actionButton: {
        width: 56,
        height: 56,
    },
    actionButtonInner: {
        width: '100%',
        height: '100%',
        alignItems: 'center',
        justifyContent: 'center',
    },
    scanAgainButton: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingVertical: spacing.md,
        paddingHorizontal: spacing.xl,
        gap: spacing.sm,
    },
    scanAgainText: {
        fontSize: typography.fontSizes.base,
        fontWeight: typography.fontWeights.bold as any,
        color: colors.neutral.white,
    },
    noPermissionText: {
        fontSize: typography.fontSizes.lg,
        fontWeight: typography.fontWeights.bold as any,
        color: colors.neutral.white,
        marginTop: spacing.md,
        textAlign: 'center',
    },
    noPermissionSubtext: {
        fontSize: typography.fontSizes.sm,
        color: colors.neutral.gray400,
        marginTop: spacing.sm,
        textAlign: 'center',
        paddingHorizontal: spacing.xl,
    },
    settingsButton: {
        paddingVertical: spacing.md,
        paddingHorizontal: spacing.xl,
    },
    settingsButtonText: {
        fontSize: typography.fontSizes.base,
        fontWeight: typography.fontWeights.bold as any,
        color: colors.neutral.white,
    },
});
