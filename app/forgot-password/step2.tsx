import React, { useState, useEffect } from 'react';
import {
    View,
    Text,
    StyleSheet,
    TextInput,
    Pressable,
    ActivityIndicator
} from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { AuthLayout } from '../../components/AuthLayout';
import { colors, spacing, typography, borderRadius, shadows } from '../../constants/theme';
import { authService } from '../../services/authService';
import AsyncStorage from '@react-native-async-storage/async-storage';

export default function ForgotPasswordStep2() {
    const router = useRouter();
    const { mode } = useLocalSearchParams<{ mode?: string }>();
    const isChangePassword = mode === 'change';
    const [otp, setOtp] = useState(['', '', '', '', '', '']);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');
    const [timer, setTimer] = useState(60);
    const [email, setEmail] = useState('');

    useEffect(() => {
        loadEmail();
        const interval = setInterval(() => {
            setTimer((prev) => (prev > 0 ? prev - 1 : 0));
        }, 1000);
        return () => clearInterval(interval);
    }, []);

    const loadEmail = async () => {
        const storedEmail = await AsyncStorage.getItem('recovery_email');
        if (storedEmail) setEmail(storedEmail);
    };

    const handleOtpChange = (text: string, index: number) => {
        const newOtp = [...otp];
        newOtp[index] = text;
        setOtp(newOtp);

        if (text && index < 5) {
            // Auto focus next input logic would go here if using Refs
            // For now simplified
        }
    };

    const handleResend = async () => {
        if (timer > 0) return;
        setLoading(true);
        await authService.sendRecoveryOTP(email);
        setTimer(60);
        setLoading(false);
    };

    const handleVerify = async () => {
        const otpString = otp.join('');
        if (otpString.length < 6) {
            setError('Kode OTP harus 6 digit');
            return;
        }

        setLoading(true);
        setError('');

        const result = await authService.verifyRecoveryOTP(email, otpString);

        setLoading(false);

        if (result.success) {
            // User is now logged in, proceed to reset password
            router.push(`/forgot-password/step3${isChangePassword ? '?mode=change' : ''}`);
        } else {
            setError(result.error || 'Kode OTP salah. Coba lagi.');
        }
    };

    return (
        <AuthLayout
            title={isChangePassword ? "Verifikasi Email" : "Verifikasi OTP"}
            description={`Kode verifikasi telah dikirim ke ${email}`}
            step={2}
            totalSteps={3}
        >
            <View style={styles.form}>
                <View style={styles.otpContainer}>
                    {otp.map((digit, index) => (
                        <TextInput
                            key={index}
                            style={styles.otpInput}
                            value={digit}
                            onChangeText={(text) => handleOtpChange(text, index)}
                            keyboardType="numeric"
                            maxLength={1}
                            selectTextOnFocus
                        />
                    ))}
                </View>

                <View style={styles.resendContainer}>
                    <Text style={styles.resendText}>Tidak menerima kode? </Text>
                    <Pressable onPress={handleResend} disabled={timer > 0}>
                        <Text style={[styles.resendLink, timer > 0 && styles.resendDisabled]}>
                            {timer > 0 ? `Kirim Ulang (${timer}s)` : 'Kirim Ulang'}
                        </Text>
                    </Pressable>
                </View>

                {error ? (
                    <Text style={styles.errorText}>{error}</Text>
                ) : null}

                <Pressable
                    style={[styles.button, otp.join('').length < 6 && styles.buttonDisabled]}
                    onPress={handleVerify}
                    disabled={otp.join('').length < 6 || loading}
                >
                    {loading ? (
                        <ActivityIndicator color="#FFFFFF" />
                    ) : (
                        <Text style={styles.buttonText}>Verifikasi</Text>
                    )}
                </Pressable>
            </View>
        </AuthLayout>
    );
}

const styles = StyleSheet.create({
    form: {
        marginTop: spacing.md,
    },
    otpContainer: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        marginBottom: spacing.lg,
    },
    otpInput: {
        width: 45,
        height: 50,
        borderRadius: borderRadius.lg,
        borderWidth: 1,
        borderColor: colors.neutral.gray300,
        fontSize: typography.fontSizes.xl,
        fontWeight: 'bold',
        textAlign: 'center',
        backgroundColor: colors.neutral.gray50,
        color: colors.neutral.gray900,
    },
    resendContainer: {
        flexDirection: 'row',
        justifyContent: 'center',
        marginBottom: spacing.xl,
    },
    resendText: {
        color: colors.neutral.gray600,
        fontSize: typography.fontSizes.sm,
    },
    resendLink: {
        color: colors.primary.purple,
        fontWeight: 'bold',
        fontSize: typography.fontSizes.sm,
    },
    resendDisabled: {
        color: colors.neutral.gray400,
    },
    errorText: {
        color: colors.error,
        textAlign: 'center',
        marginBottom: spacing.md,
        fontSize: typography.fontSizes.sm,
    },
    button: {
        height: 54,
        backgroundColor: colors.primary.purple,
        borderRadius: borderRadius.lg,
        alignItems: 'center',
        justifyContent: 'center',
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
