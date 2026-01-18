import React, { useState } from 'react';
import {
    View,
    Text,
    StyleSheet,
    TextInput,
    Pressable,
    ActivityIndicator
} from 'react-native';
import { useRouter } from 'expo-router';
import Ionicons from '@expo/vector-icons/Ionicons';
import { AuthLayout } from '../../components/AuthLayout';
import { colors, spacing, typography, shadows, gradients } from '../../constants/theme';
import { authService } from '../../services/authService';
import { GradientBorderView } from '../../components/GradientBorderView';
import AsyncStorage from '@react-native-async-storage/async-storage';

export default function SignupStep1() {
    const router = useRouter();
    const [email, setEmail] = useState('');
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');

    const isValidEmail = (email: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);

    const handleSendOtp = async () => {
        if (!isValidEmail(email)) {
            setError('Format email tidak valid');
            return;
        }

        setLoading(true);
        setError('');

        const result = await authService.sendOTP(email);

        if (!result.success) {
            setError(result.error || 'Gagal mengirim kode verifikasi');
            setLoading(false);
            return;
        }

        // Store email for next steps
        await AsyncStorage.setItem('signup_email', email);
        setLoading(false);
        router.push('/signup/step2');
    };

    const isFormValid = isValidEmail(email);

    return (
        <AuthLayout
            title="Daftar"
            description="Masukkan email Anda untuk menerima kode verifikasi"
            step={1}
            totalSteps={4}
        >
            <View style={styles.form}>
                <View style={styles.inputContainer}>
                    <Text style={styles.label}>Email</Text>
                    <GradientBorderView useGlassBackground={true}>
                        <View style={styles.inputWrapper}>
                            <Ionicons
                                name="mail-outline"
                                size={20}
                                color={colors.neutral.gray400}
                                style={styles.inputIcon}
                            />
                            <TextInput
                                style={styles.input}
                                placeholder="contoh@email.com"
                                placeholderTextColor={colors.neutral.gray400}
                                value={email}
                                onChangeText={(text) => {
                                    setEmail(text);
                                    if (error) setError('');
                                }}
                                keyboardType="email-address"
                                autoCapitalize="none"
                                autoComplete="email"
                            />
                        </View>
                    </GradientBorderView>
                </View>

                {error ? <Text style={styles.errorText}>{error}</Text> : null}

                <GradientBorderView
                    colors={isFormValid ? gradients.primary : ['#D1D5DB', '#D1D5DB']}
                    style={{ backgroundColor: 'transparent' }}
                    containerStyle={{ marginTop: spacing.lg, ...shadows.md }}
                >
                    <Pressable
                        style={[styles.button, !isFormValid && styles.buttonDisabled]}
                        onPress={handleSendOtp}
                        disabled={!isFormValid || loading}
                    >
                        {loading ? (
                            <ActivityIndicator color="#FFFFFF" />
                        ) : (
                            <Text style={styles.buttonText}>Kirim Kode</Text>
                        )}
                    </Pressable>
                </GradientBorderView>

                <View style={styles.footer}>
                    <Text style={styles.footerText}>Sudah punya akun? </Text>
                    <Pressable onPress={() => router.push('/login')}>
                        <Text style={styles.loginLink}>Masuk</Text>
                    </Pressable>
                </View>
            </View>
        </AuthLayout>
    );
}

const styles = StyleSheet.create({
    form: { marginTop: spacing.md },
    inputContainer: { marginBottom: spacing.lg },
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
        backgroundColor: 'rgba(255, 255, 255, 0.4)',
        paddingHorizontal: spacing.md,
    },
    inputIcon: { marginRight: spacing.sm },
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
        height: 54,
        backgroundColor: colors.primary.purple,
        alignItems: 'center',
        justifyContent: 'center',
    },
    buttonDisabled: { backgroundColor: colors.neutral.gray300 },
    buttonText: {
        fontSize: typography.fontSizes.base,
        fontWeight: typography.fontWeights.bold as any,
        color: colors.neutral.white,
    },
    footer: {
        flexDirection: 'row',
        justifyContent: 'center',
        marginTop: spacing.xl,
    },
    footerText: {
        fontSize: typography.fontSizes.sm,
        color: colors.neutral.gray600,
    },
    loginLink: {
        fontSize: typography.fontSizes.sm,
        fontWeight: typography.fontWeights.bold as any,
        color: colors.primary.purpleDark,
    },
});
