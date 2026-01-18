import React, { useState } from 'react';
import {
    View,
    Text,
    StyleSheet,
    TextInput,
    Pressable,
    ActivityIndicator
} from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import Ionicons from '@expo/vector-icons/Ionicons';
import { AuthLayout } from '../../components/AuthLayout';
import { colors, spacing, typography, borderRadius, shadows } from '../../constants/theme';
import { authService } from '../../services/authService';
import AsyncStorage from '@react-native-async-storage/async-storage';

export default function ForgotPasswordStep1() {
    const router = useRouter();
    const { mode } = useLocalSearchParams<{ mode?: string }>();
    const isChangePassword = mode === 'change';
    const [email, setEmail] = useState('');
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');

    const handleSendOtp = async () => {
        if (!email) {
            setError('Email harus diisi');
            return;
        }

        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        if (!emailRegex.test(email)) {
            setError('Format email tidak valid');
            return;
        }

        setLoading(true);
        setError('');

        const result = await authService.sendRecoveryOTP(email);

        setLoading(false);

        if (result.success) {
            await AsyncStorage.setItem('recovery_email', email);
            await AsyncStorage.setItem('password_mode', isChangePassword ? 'change' : 'forgot');
            router.push(`/forgot-password/step2${isChangePassword ? '?mode=change' : ''}`);
        } else {
            setError(result.error || 'Gagal mengirim OTP. Pastikan email terdaftar.');
        }
    };

    const isFormValid = email.length > 0;

    return (
        <AuthLayout
            title={isChangePassword ? "Ubah Password" : "Lupa Password"}
            description={isChangePassword ? "Masukkan email Anda untuk verifikasi" : "Masukkan email terdaftar untuk reset password"}
            step={1}
            totalSteps={3}
        >
            <View style={styles.form}>
                <View style={styles.inputContainer}>
                    <Text style={styles.label}>Email</Text>
                    <View style={styles.inputWrapper}>
                        <Ionicons
                            name="mail-outline"
                            size={20}
                            color={colors.neutral.gray400}
                            style={styles.inputIcon}
                        />
                        <TextInput
                            style={styles.input}
                            placeholder="Masukkan email"
                            placeholderTextColor={colors.neutral.gray400}
                            value={email}
                            onChangeText={(text) => {
                                setEmail(text);
                                if (error) setError('');
                            }}
                            keyboardType="email-address"
                            autoCapitalize="none"
                            autoFocus
                        />
                    </View>
                </View>

                {error ? (
                    <Text style={styles.errorText}>{error}</Text>
                ) : null}

                <Pressable
                    style={[
                        styles.button,
                        !isFormValid && styles.buttonDisabled
                    ]}
                    onPress={handleSendOtp}
                    disabled={!isFormValid || loading}
                >
                    {loading ? (
                        <ActivityIndicator color="#FFFFFF" />
                    ) : (
                        <Text style={styles.buttonText}>Kirim OTP</Text>
                    )}
                </Pressable>
            </View>
        </AuthLayout>
    );
}

const styles = StyleSheet.create({
    form: {
        marginTop: spacing.sm,
    },
    inputContainer: {
        marginBottom: spacing.md,
    },
    label: {
        fontSize: typography.fontSizes.sm,
        fontWeight: typography.fontWeights.semibold as any,
        color: colors.neutral.gray700,
        marginBottom: spacing.xs,
        marginLeft: 4,
    },
    inputWrapper: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: colors.neutral.gray50,
        borderRadius: borderRadius.lg,
        borderWidth: 1,
        borderColor: colors.neutral.gray200,
        paddingHorizontal: spacing.md,
    },
    inputIcon: {
        marginRight: spacing.sm,
    },
    input: {
        flex: 1,
        height: 50,
        fontSize: typography.fontSizes.base,
        color: colors.neutral.gray900,
    },
    errorText: {
        fontSize: typography.fontSizes.sm,
        color: colors.error,
        marginBottom: spacing.md,
        textAlign: 'center',
    },
    button: {
        height: 50,
        backgroundColor: colors.primary.purple,
        borderRadius: borderRadius.lg,
        alignItems: 'center',
        justifyContent: 'center',
        marginTop: spacing.xs,
        ...shadows.md,
    },
    buttonDisabled: {
        backgroundColor: colors.neutral.gray300,
        shadowOpacity: 0,
        elevation: 0,
    },
    buttonText: {
        fontSize: typography.fontSizes.base,
        fontWeight: typography.fontWeights.bold as any,
        color: colors.neutral.white,
    },
});
