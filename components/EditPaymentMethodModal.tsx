import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, TextInput, Pressable, ActivityIndicator } from 'react-native';
import { CustomModal } from './CustomModal';
import { PaymentProviderDropdown } from './PaymentProviderDropdown';
import { colors, spacing, typography, borderRadius } from '../constants/theme';
import { profileService } from '../services/profileService';

interface EditPaymentMethodModalProps {
    visible: boolean;
    onClose: () => void;
    method: {
        id: string;
        provider: string;
        account_number: string;
        account_name: string;
        type: 'bank' | 'ewallet';
    } | null;
    onSuccess: () => void;
}

export const EditPaymentMethodModal: React.FC<EditPaymentMethodModalProps> = ({
    visible,
    onClose,
    method,
    onSuccess
}) => {
    const [type, setType] = useState<'bank' | 'ewallet'>('bank');
    const [provider, setProvider] = useState('');
    const [accountNumber, setAccountNumber] = useState('');
    const [accountName, setAccountName] = useState('');
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');

    useEffect(() => {
        if (method) {
            setType(method.type);
            setProvider(method.provider);
            setAccountNumber(method.account_number);
            setAccountName(method.account_name || '');
        }
    }, [method, visible]);

    const handleUpdate = async () => {
        if (!method) return;
        if (!provider || !accountNumber || !accountName) {
            setError('Semua field harus diisi');
            return;
        }

        setLoading(true);
        setError('');

        try {
            const success = await profileService.updatePaymentMethod(method.id, {
                provider,
                account_number: accountNumber,
                account_name: accountName,
                type: type,
            });

            if (success) {
                onSuccess();
                onClose();
            } else {
                setError('Gagal memperbarui metode pembayaran');
            }
        } catch (err) {
            setError('Terjadi kesalahan. Silakan coba lagi.');
        } finally {
            setLoading(false);
        }
    };

    return (
        <CustomModal
            visible={visible}
            onClose={onClose}
            title="Edit Metode Pembayaran"
        >
            <View style={styles.container}>
                <View style={styles.typeSelector}>
                    <Pressable
                        style={[styles.typeBtn, type === 'bank' && styles.typeBtnActive]}
                        onPress={() => setType('bank')}
                    >
                        <Text style={[styles.typeText, type === 'bank' && styles.typeTextActive]}>Bank</Text>
                    </Pressable>
                    <Pressable
                        style={[styles.typeBtn, type === 'ewallet' && styles.typeBtnActive]}
                        onPress={() => setType('ewallet')}
                    >
                        <Text style={[styles.typeText, type === 'ewallet' && styles.typeTextActive]}>E-Wallet</Text>
                    </Pressable>
                </View>

                <View style={styles.inputGroup}>
                    <Text style={styles.label}>Provider</Text>
                    <PaymentProviderDropdown
                        value={provider}
                        onSelect={setProvider}
                        placeholder={type === 'bank' ? "Pilih Bank" : "Pilih E-Wallet"}
                    />
                </View>

                <View style={styles.inputGroup}>
                    <Text style={styles.label}>
                        {type === 'bank' ? 'Nomor Rekening' : 'Nomor HP'}
                    </Text>
                    <TextInput
                        style={styles.input}
                        placeholder="Masukkan nomor"
                        placeholderTextColor="rgba(255,255,255,0.4)"
                        value={accountNumber}
                        onChangeText={setAccountNumber}
                        keyboardType="numeric"
                    />
                </View>

                <View style={styles.inputGroup}>
                    <Text style={styles.label}>Nama Pemilik</Text>
                    <TextInput
                        style={styles.input}
                        placeholder="Masukkan nama sesuai akun"
                        placeholderTextColor="rgba(255,255,255,0.4)"
                        value={accountName}
                        onChangeText={setAccountName}
                    />
                </View>

                {error ? <Text style={styles.errorText}>{error}</Text> : null}

                <Pressable
                    style={[styles.submitBtn, loading && styles.btnDisabled]}
                    onPress={handleUpdate}
                    disabled={loading}
                >
                    {loading ? <ActivityIndicator color="#fff" /> : <Text style={styles.submitBtnText}>Simpan Perubahan</Text>}
                </Pressable>
            </View>
        </CustomModal>
    );
};

const styles = StyleSheet.create({
    container: {
        padding: spacing.md,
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
        borderRadius: borderRadius.md,
        backgroundColor: 'rgba(255,255,255,0.1)',
        borderWidth: 1,
        borderColor: 'rgba(255,255,255,0.2)',
    },
    typeBtnActive: {
        backgroundColor: colors.neutral.white,
        borderColor: colors.neutral.white,
    },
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
        backgroundColor: 'rgba(255,255,255,0.1)',
        borderRadius: borderRadius.lg,
        paddingHorizontal: spacing.md,
        borderWidth: 1,
        borderColor: 'rgba(255,255,255,0.2)',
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
        backgroundColor: colors.neutral.white,
        height: 54,
        borderRadius: borderRadius.lg,
        alignItems: 'center',
        justifyContent: 'center',
        marginTop: spacing.sm,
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
