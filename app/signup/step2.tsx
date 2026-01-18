import React, { useState, useEffect } from 'react';
import {
    View,
    Text,
    StyleSheet,
    Pressable,
    ActivityIndicator
} from 'react-native';
import { useRouter } from 'expo-router';
import { AuthLayout } from '../../components/AuthLayout';
import { OtpInput } from '../../components/OtpInput';
import { colors, spacing, typography, shadows, gradients } from '../../constants/theme';
import { authService } from '../../services/authService';
import { GradientBorderView } from '../../components/GradientBorderView';
import AsyncStorage from '@react-native-async-storage/async-storage';

export default function SignupStep2() {
    const router = useRouter();
    const [otp, setOtp] = useState('');
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');
    const [timer, setTimer] = useState(60);

    useEffect(() => {
        const interval = setInterval(() => {
            setTimer((prev) => (prev > 0 ? prev - 1 : 0));
        }, 1000);
        return () => clearInterval(interval);
    }, []);

    const handleVerifyOtp = async () => {
        if (otp.length < 6) {
            setError('Kode verifikasi harus 6 digit');
            return;
        }

        setLoading(true);
        setError('');

        const email = await AsyncStorage.getItem('signup_email');
        if (!email) {
            setError('Email tidak ditemukan. Silakan mulai dari awal.');
            setLoading(false);
            return;
        }

        const result = await authService.verifyOTP(email, otp);

        if (!result.success) {
            setError(result.error || 'Kode verifikasi salah atau kedaluwarsa');
            setLoading(false);
            return;
        }

        // Store user ID for Step 4
        if (result.userId) {
            await AsyncStorage.setItem('signup_user_id', result.userId);
        }

        setLoading(false);
        router.push('/signup/step3');
    };

    const handleResendOtp = async () => {
        if (timer > 0) return;

        const email = await AsyncStorage.getItem('signup_email');
        if (email) {
            await authService.sendOTP(email);
            setTimer(60);
        }
    };

    const isFormValid = otp.length === 6;

    return (
        <AuthLayout
            title="Masukkan Kode Verifikasi"
            description="Kode telah dikirim ke email Anda. Silakan masukkan 6 digit kode tersebut."
            step={2}
            totalSteps={4}
        >
            <View style={styles.form}>
                <OtpInput
                    value={otp}
                    onChangeText={(text) => {
                        setOtp(text);
                        if (error) setError('');
                    }}
                />

                {error ? <Text style={styles.errorText}>{error}</Text> : null}

                <GradientBorderView
                    colors={isFormValid ? gradients.primary : ['#D1D5DB', '#D1D5DB']}
                    style={{ backgroundColor: 'transparent' }}
                    containerStyle={{ marginTop: spacing.md, width: '100%', ...shadows.md }}
                >
                    <Pressable
                        style={[styles.button, !isFormValid && styles.buttonDisabled]}
                        onPress={handleVerifyOtp}
                        disabled={!isFormValid || loading}
                    >
                        {loading ? (
                            <ActivityIndicator color="#FFFFFF" />
                        ) : (
                            <Text style={styles.buttonText}>Selanjutnya</Text>
                        )}
                    </Pressable>
                </GradientBorderView>

                <View style={styles.footer}>
                    <Text style={styles.footerText}>Tidak menerima kode? </Text>
                    <Pressable onPress={handleResendOtp} disabled={timer > 0}>
                        <Text style={[styles.resendLink, timer > 0 && styles.resendLinkDisabled]}>
                            Kirim Ulang {timer > 0 ? `(${timer}s)` : ''}
                        </Text>
                    </Pressable>
                </View>
            </View>
        </AuthLayout>
    );
}

const styles = StyleSheet.create({
    form: {
        marginTop: spacing.md,
        alignItems: 'center',
    },
    errorText: {
        fontSize: typography.fontSizes.sm,
        color: colors.error,
        marginBottom: spacing.md,
        textAlign: 'center',
    },
    button: {
        width: '100%',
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
    resendLink: {
        fontSize: typography.fontSizes.sm,
        fontWeight: typography.fontWeights.bold as any,
        color: colors.primary.purpleDark,
    },
    resendLinkDisabled: { color: colors.neutral.gray400 },
});
