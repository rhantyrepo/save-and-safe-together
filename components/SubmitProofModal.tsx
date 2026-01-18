import React, { useState } from 'react';
import { View, Text, StyleSheet, Modal, Pressable, TextInput, Image, KeyboardAvoidingView, Platform, TouchableWithoutFeedback, Keyboard, ScrollView } from 'react-native';
import { BlurView } from 'expo-blur';
import { colors, spacing, typography, borderRadius, shadows, gradients } from '../constants/theme';
import Ionicons from '@expo/vector-icons/Ionicons';
import { LinearGradient } from 'expo-linear-gradient';
import * as ImagePicker from 'expo-image-picker';
import { CustomAlertModal } from './CustomAlertModal';

interface SubmitProofModalProps {
    visible: boolean;
    onClose: () => void;
    onSubmit: (amount: number, proofUri: string) => void;
    loading?: boolean;
}

export const SubmitProofModal = ({ visible, onClose, onSubmit, loading = false }: SubmitProofModalProps) => {
    const [amount, setAmount] = useState('');
    const [proofImage, setProofImage] = useState<string | null>(null);
    const [alertConfig, setAlertConfig] = useState<{ visible: boolean; title: string; message: string; type: 'default' | 'destructive' | 'success' }>({
        visible: false,
        title: '',
        message: '',
        type: 'default'
    });

    const showAlert = (title: string, message: string, type: 'default' | 'destructive' | 'success' = 'default') => {
        setAlertConfig({ visible: true, title, message, type });
    };

    const hideAlert = () => {
        setAlertConfig(prev => ({ ...prev, visible: false }));
    };

    const handlePickImage = async () => {
        const result = await ImagePicker.launchImageLibraryAsync({
            mediaTypes: ImagePicker.MediaTypeOptions.Images,
            quality: 0.8,
        });

        if (!result.canceled && result.assets && result.assets.length > 0) {
            setProofImage(result.assets[0].uri);
        }
    };

    const handleTakePhoto = async () => {
        const { status } = await ImagePicker.requestCameraPermissionsAsync();
        if (status !== 'granted') {
            showAlert('Izin Diperlukan', 'Akses kamera diperlukan untuk mengambil foto bukti.', 'destructive');
            return;
        }

        const result = await ImagePicker.launchCameraAsync({
            quality: 0.8,
        });

        if (!result.canceled && result.assets && result.assets.length > 0) {
            setProofImage(result.assets[0].uri);
        }
    };

    const handleSubmit = () => {
        const numericAmount = parseInt(amount.replace(/[^0-9]/g, ''), 10);
        if (isNaN(numericAmount) || numericAmount <= 0) {
            showAlert('Perhatian', 'Masukkan nominal yang valid', 'destructive');
            return;
        }
        if (!proofImage) {
            showAlert('Perhatian', 'Mohon unggah bukti transfer', 'destructive');
            return;
        }

        onSubmit(numericAmount, proofImage);
        // Reset state
        setAmount('');
        setProofImage(null);
    };

    if (!visible) return null;

    return (
        <Modal
            visible={visible}
            transparent
            animationType="fade"
            onRequestClose={onClose}
        >
            <TouchableWithoutFeedback onPress={Keyboard.dismiss}>
                <View style={styles.overlay}>
                    <Pressable style={styles.backdrop} onPress={onClose} />

                    <KeyboardAvoidingView
                        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
                        style={styles.keyboardView}
                    >
                        <LinearGradient
                            colors={gradients.card}
                            start={{ x: 0, y: 0 }}
                            end={{ x: 1, y: 1 }}
                            style={styles.modalContent}
                        >
                            <BlurView intensity={60} tint="light" style={StyleSheet.absoluteFill} />
                            <View style={styles.header}>
                                <Text style={[styles.title, { color: colors.neutral.white }]}>Konfirmasi Kontribusi</Text>
                                <Pressable onPress={onClose} style={styles.closeButton}>
                                    <Ionicons name="close" size={24} color={colors.neutral.white} />
                                </Pressable>
                            </View>

                            <ScrollView showsVerticalScrollIndicator={false}>
                                <View style={styles.formSection}>
                                    <Text style={[styles.label, { color: 'rgba(255,255,255,0.7)' }]}>Nominal Transfer</Text>
                                    <View style={[styles.amountInputContainer, { borderBottomColor: 'rgba(255,255,255,0.3)' }]}>
                                        <Text style={[styles.currencyPrefix, { color: colors.neutral.white }]}>Rp</Text>
                                        <TextInput
                                            style={[styles.amountInput, { color: colors.neutral.white }]}
                                            value={amount}
                                            onChangeText={setAmount}
                                            keyboardType="numeric"
                                            placeholder="0"
                                            placeholderTextColor="rgba(255,255,255,0.3)"
                                            autoFocus
                                        />
                                    </View>
                                    <Text style={[styles.helperText, { color: 'rgba(255,255,255,0.5)' }]}>Masukkan nominal persis seperti yang Anda transfer.</Text>
                                </View>

                                <View style={[styles.divider, { backgroundColor: 'rgba(255,255,255,0.1)' }]} />

                                <View style={styles.uploadSection}>
                                    <Text style={[styles.label, { color: 'rgba(255,255,255,0.7)' }]}>Bukti Transfer (Foto/Screenshot)</Text>

                                    {proofImage ? (
                                        <View style={styles.previewContainer}>
                                            <Image source={{ uri: proofImage }} style={styles.previewImage} />
                                            <Pressable
                                                style={styles.removeImageButton}
                                                onPress={() => setProofImage(null)}
                                            >
                                                <Ionicons name="trash-outline" size={20} color={colors.neutral.white} />
                                            </Pressable>
                                        </View>
                                    ) : (
                                        <View style={styles.uploadOptions}>
                                            <Pressable style={[styles.uploadBox, { backgroundColor: 'rgba(255,255,255,0.2)', borderColor: 'rgba(255,255,255,0.3)', borderWidth: 0.3 }]} onPress={handlePickImage}>
                                                <View style={[styles.iconCircle, { backgroundColor: 'rgba(255,255,255,0.2)' }]}>
                                                    <Ionicons name="image-outline" size={28} color={colors.neutral.white} />
                                                </View>
                                                <Text style={[styles.uploadLabel, { color: colors.neutral.white }]}>Galeri</Text>
                                            </Pressable>

                                            <Pressable style={[styles.uploadBox, { backgroundColor: 'rgba(255,255,255,0.2)', borderColor: 'rgba(255,255,255,0.3)', borderWidth: 0.3 }]} onPress={handleTakePhoto}>
                                                <View style={[styles.iconCircle, { backgroundColor: 'rgba(255,255,255,0.2)' }]}>
                                                    <Ionicons name="camera-outline" size={28} color={colors.neutral.white} />
                                                </View>
                                                <Text style={[styles.uploadLabel, { color: colors.neutral.white }]}>Kamera</Text>
                                            </Pressable>
                                        </View>
                                    )}
                                </View>

                                <Pressable
                                    style={[
                                        styles.submitButton,
                                        { backgroundColor: colors.neutral.white },
                                        (!amount || !proofImage) && styles.submitButtonDisabled
                                    ]}
                                    onPress={handleSubmit}
                                    disabled={!amount || !proofImage || loading}
                                >
                                    <Ionicons name="checkmark-circle" size={20} color={colors.primary.purpleDark} />
                                    <Text style={[styles.submitButtonText, { color: colors.primary.purpleDark }]}>Selesai</Text>
                                    {loading && <View style={styles.loadingSpinner} />}
                                </Pressable>
                            </ScrollView>
                        </LinearGradient>
                    </KeyboardAvoidingView>
                </View>
            </TouchableWithoutFeedback>

            {/* Custom Alert Modal - NO native alert */}
            <CustomAlertModal
                visible={alertConfig.visible}
                title={alertConfig.title}
                message={alertConfig.message}
                onConfirm={hideAlert}
                onCancel={hideAlert}
                type={alertConfig.type}
                confirmText="OK"
                cancelText=""
            />
        </Modal>
    );
};

const styles = StyleSheet.create({
    overlay: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        padding: spacing.xl,
    },
    backdrop: {
        ...StyleSheet.absoluteFillObject,
        backgroundColor: 'rgba(0,0,0,0.6)',
    },
    keyboardView: {
        width: '100%',
        alignItems: 'center',
    },
    modalContent: {
        borderRadius: 24,
        width: '100%',
        maxWidth: 400,
        padding: spacing.xl,
        ...shadows.lg,
    },
    header: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: spacing.lg,
    },
    title: {
        fontSize: typography.fontSizes.lg,
        fontWeight: typography.fontWeights.bold as any,
        color: colors.neutral.gray900,
    },
    closeButton: {
        padding: 4,
        backgroundColor: 'rgba(255,255,255,0.1)',
        borderRadius: borderRadius.full,
    },
    formSection: {
        marginBottom: spacing.md,
    },
    label: {
        fontSize: typography.fontSizes.xs,
        fontWeight: typography.fontWeights.semibold as any,
        color: colors.neutral.gray500,
        textTransform: 'uppercase',
        letterSpacing: 0.5,
        marginBottom: spacing.sm,
    },
    amountInputContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        borderBottomWidth: 2,
        borderBottomColor: colors.primary.purple,
        paddingVertical: spacing.xs,
    },
    currencyPrefix: {
        fontSize: typography.fontSizes['2xl'],
        fontWeight: typography.fontWeights.bold as any,
        color: colors.neutral.gray900,
        marginRight: spacing.xs,
    },
    amountInput: {
        flex: 1,
        fontSize: typography.fontSizes['3xl'],
        fontWeight: typography.fontWeights.bold as any,
        color: colors.neutral.gray900,
        padding: 0,
    },
    helperText: {
        fontSize: 10,
        color: colors.neutral.gray400,
        marginTop: spacing.xs,
    },
    divider: {
        height: 1,
        backgroundColor: colors.neutral.gray100,
        marginVertical: spacing.lg,
    },
    uploadSection: {
        marginBottom: spacing.xl,
    },
    uploadOptions: {
        flexDirection: 'row',
        gap: spacing.md,
        marginTop: spacing.xs,
    },
    uploadBox: {
        flex: 1,
        height: 100,
        borderWidth: 2,
        borderColor: colors.neutral.gray100,
        borderStyle: 'dashed',
        borderRadius: borderRadius.lg,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: colors.neutral.gray50,
        gap: spacing.xs,
    },
    iconCircle: {
        width: 48,
        height: 48,
        borderRadius: 24,
        backgroundColor: colors.primary.pinkLight,
        alignItems: 'center',
        justifyContent: 'center',
    },
    uploadLabel: {
        fontSize: typography.fontSizes.xs,
        fontWeight: typography.fontWeights.medium as any,
        color: colors.neutral.gray700,
    },
    previewContainer: {
        width: '100%',
        height: 200,
        borderRadius: borderRadius.lg,
        overflow: 'hidden',
        position: 'relative',
    },
    previewImage: {
        width: '100%',
        height: '100%',
        resizeMode: 'cover',
    },
    removeImageButton: {
        position: 'absolute',
        top: 8,
        right: 8,
        backgroundColor: 'rgba(255, 59, 48, 0.8)',
        width: 36,
        height: 36,
        borderRadius: 18,
        alignItems: 'center',
        justifyContent: 'center',
    },
    submitButton: {
        backgroundColor: colors.primary.purple,
        height: 56,
        borderRadius: borderRadius.xl,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: spacing.sm,
        ...shadows.md,
    },
    submitButtonDisabled: {
        backgroundColor: colors.neutral.gray200,
        opacity: 0.5,
        elevation: 0,
        shadowOpacity: 0,
    },
    submitButtonText: {
        color: colors.primary.purpleDark,
        fontSize: typography.fontSizes.base,
        fontWeight: typography.fontWeights.bold as any,
    },
    loadingSpinner: {
        // Will be replaced with an actual spinner if needed
    }
});
