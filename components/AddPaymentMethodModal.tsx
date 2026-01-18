import React, { useState } from 'react';
import { View, Text, StyleSheet, TextInput, Pressable, ActivityIndicator, ScrollView, Dimensions } from 'react-native';
import { CustomBottomSheet } from './CustomBottomSheet';
import { PaymentProviderDropdown } from './PaymentProviderDropdown';
import { colors, spacing, typography, borderRadius, gradients } from '../constants/theme';
import { profileService } from '../services/profileService';
import { GradientBorderView } from './GradientBorderView';

const { height: SCREEN_HEIGHT } = Dimensions.get('window');

interface AddPaymentMethodModalProps {
    visible: boolean;
    onClose: () => void;
    userId: string;
    onSuccess: () => void;
}

export const AddPaymentMethodModal: React.FC<AddPaymentMethodModalProps> = ({
    visible,
    onClose,
    userId,
    onSuccess
}) => {
    const [type, setType] = useState<'bank' | 'ewallet'>('bank');
    const [provider, setProvider] = useState('');
    const [accountNumber, setAccountNumber] = useState('');
    const [accountName, setAccountName] = useState('');
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');

    const handleAdd = async () => {
        if (!provider || !accountNumber || !accountName) {
            setError('Semua field harus diisi');
            return;
        }

        setLoading(true);
        setError('');

        try {
            const success = await profileService.addPaymentMethod(userId, {
                provider,
                account_number: accountNumber,
                account_name: accountName,
                type: type,
            });

            if (success) {
                onSuccess();
                resetForm();
                onClose();
            } else {
                setError('Gagal menambahkan metode pembayaran. Silakan periksa kembali data Anda.');
            }
        } catch (err) {
            setError('Terjadi kesalahan. Silakan coba lagi.');
        } finally {
            setLoading(false);
        }
    };

    const resetForm = () => {
        setProvider('');
        setAccountNumber('');
        setAccountName('');
        setError('');
    };

    return (
        <CustomBottomSheet
            visible={visible}
            onClose={onClose}
            title="Tambah Metode Pembayaran"
            height={SCREEN_HEIGHT * 0.8}
        >
            <ScrollView
                showsVerticalScrollIndicator={false}
                keyboardShouldPersistTaps="handled"
                contentContainerStyle={styles.scrollContent}
            >
                <View style={styles.titleContainer}>
                    <Text style={styles.sheetTitle}>Tambah Metode Pembayaran</Text>
                </View>

                <View style={styles.typeSelector}>
                    <GradientBorderView
                        colors={type === 'bank' ? gradients.primary : ['rgba(255,255,255,0.2)', 'rgba(255,255,255,0.2)']}
                        borderWidth={0.8}
                        style={{ backgroundColor: type === 'bank' ? colors.neutral.white : 'rgba(255,255,255,0.1)' }}
                        containerStyle={{ flex: 1 }}
                    >
                        <Pressable
                            style={styles.typeBtn}
                            onPress={() => setType('bank')}
                        >
                            <Text style={[styles.typeText, type === 'bank' && styles.typeTextActive]}>Bank</Text>
                        </Pressable>
                    </GradientBorderView>
                    <GradientBorderView
                        colors={type === 'ewallet' ? gradients.primary : ['rgba(255,255,255,0.2)', 'rgba(255,255,255,0.2)']}
                        borderWidth={0.8}
                        style={{ backgroundColor: type === 'ewallet' ? colors.neutral.white : 'rgba(255,255,255,0.1)' }}
                        containerStyle={{ flex: 1 }}
                    >
                        <Pressable
                            style={styles.typeBtn}
                            onPress={() => setType('ewallet')}
                        >
                            <Text style={[styles.typeText, type === 'ewallet' && styles.typeTextActive]}>E-Wallet</Text>
                        </Pressable>
                    </GradientBorderView>
                </View>

                <View style={styles.inputGroup}>
                    <Text style={styles.label}>Provider</Text>
                    <GradientBorderView useGlassBackground={true} borderWidth={1.0}>
                        <PaymentProviderDropdown
                            value={provider}
                            onSelect={setProvider}
                            placeholder={type === 'bank' ? "Pilih Bank" : "Pilih E-Wallet"}
                            type={type}
                        />
                    </GradientBorderView>
                </View>

                <View style={styles.inputGroup}>
                    <Text style={styles.label}>
                        {type === 'bank' ? 'Nomor Rekening' : 'Nomor HP'}
                    </Text>
                    <GradientBorderView useGlassBackground={true} borderWidth={1.0}>
                        <TextInput
                            style={styles.input}
                            placeholder="Masukkan nomor"
                            placeholderTextColor="rgba(255,255,255,0.4)"
                            value={accountNumber}
                            onChangeText={setAccountNumber}
                            keyboardType="numeric"
                        />
                    </GradientBorderView>
                </View>

                <View style={styles.inputGroup}>
                    <Text style={styles.label}>Nama Pemilik</Text>
                    <GradientBorderView useGlassBackground={true} borderWidth={1.0}>
                        <TextInput
                            style={styles.input}
                            placeholder="Masukkan nama sesuai akun"
                            placeholderTextColor="rgba(255,255,255,0.4)"
                            value={accountName}
                            onChangeText={setAccountName}
                        />
                    </GradientBorderView>
                </View>

                {error ? <Text style={styles.errorText}>{error}</Text> : null}

                <View style={{ marginTop: spacing.sm }}>
                    <GradientBorderView
                        borderWidth={1.0}
                        style={{ backgroundColor: colors.neutral.white }}
                    >
                        <Pressable
                            style={[styles.submitBtn, loading && styles.btnDisabled]}
                            onPress={handleAdd}
                            disabled={loading}
                        >
                            {loading ? <ActivityIndicator color={colors.primary.purple} /> : <Text style={styles.submitBtnText}>Simpan</Text>}
                        </Pressable>
                    </GradientBorderView>
                </View>
            </ScrollView>
        </CustomBottomSheet>
    );
};

const styles = StyleSheet.create({
    scrollContent: {
        // Content padding handled by CustomBottomSheet
    },
    titleContainer: {
        alignItems: 'center',
        marginBottom: spacing.lg,
    },
    sheetTitle: {
        fontSize: 18,
        fontWeight: 'bold',
        color: colors.neutral.white,
    },
    typeSelector: {
        flexDirection: 'row',
        gap: spacing.sm,
        marginBottom: spacing.lg,
    },
    typeBtn: {
        flex: 1,
        paddingVertical: spacing.sm,
        alignItems: 'center',
    },
    /* typeBtnActive handled via style prop of GradientBorderView */
    typeText: {
        fontSize: typography.fontSizes.sm,
        color: colors.neutral.white,
        fontWeight: typography.fontWeights.semibold as any,
    },
    typeTextActive: {
        color: colors.primary.purple,
    },
    inputGroup: {
        marginBottom: spacing.md,
    },
    label: {
        fontSize: typography.fontSizes.sm,
        fontWeight: typography.fontWeights.semibold as any,
        color: 'rgba(255,255,255,0.8)',
        marginBottom: spacing.xs,
    },
    input: {
        height: 50,
        paddingHorizontal: spacing.md,
        fontSize: typography.fontSizes.base,
        color: colors.neutral.white,
    },
    errorText: {
        color: '#FF8A80',
        fontSize: typography.fontSizes.sm,
        marginBottom: spacing.md,
        textAlign: 'center',
    },
    submitBtn: {
        height: 54,
        alignItems: 'center',
        justifyContent: 'center',
    },
    btnDisabled: {
        opacity: 0.7,
    },
    submitBtnText: {
        color: colors.primary.purple,
        fontSize: typography.fontSizes.base,
        fontWeight: typography.fontWeights.bold as any,
    },
});
