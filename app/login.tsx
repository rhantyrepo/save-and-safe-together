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
import { AuthLayout } from '../components/AuthLayout';
import { colors, spacing, typography, borderRadius, shadows, gradients } from '../constants/theme';
import { authService } from '../services/authService';
import { CustomAlertModal } from '../components/CustomAlertModal';
import { GradientBorderView } from '../components/GradientBorderView';

export default function LoginPage() {
    const router = useRouter();
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [showPassword, setShowPassword] = useState(false);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');
    const [alertVisible, setAlertVisible] = useState(false);
    const [alertConfig, setAlertConfig] = useState({ title: '', message: '' });

    const showAlert = (title: string, message: string) => {
        setAlertConfig({ title, message });
        setAlertVisible(true);
    };
    const handleLogin = async () => {
        if (!email || !password) {
            showAlert('Input Tidak Lengkap', 'Email dan password harus diisi');
            return;
        }

        setLoading(true);
        setError('');

        console.log('Attempting to login with:', email);
        try {
            // Login with 30-second timeout
            const timeoutPromise = new Promise<{ success: boolean; error?: string }>((resolve) =>
                setTimeout(() => resolve({ success: false, error: 'timeout' }), 10000)
            );

            const result = await Promise.race([
                authService.signInWithPassword(email, password),
                timeoutPromise
            ]);

            setLoading(false);

            if (result.success) {
                router.replace('/(tabs)/dashboard');
                return;
            }

            // Handle timeout
            if (result.error === 'timeout') {
                showAlert('Koneksi Lambat', 'Login memakan waktu terlalu lama. Periksa koneksi internet Anda.');
                return;
            }

            // Handle other errors
            let errorMsg = 'Email atau password salah';
            if (result.error?.includes('Invalid login credentials')) {
                errorMsg = 'Email atau password yang Anda masukkan salah. Silakan coba lagi.';
            } else if (result.error?.includes('Email not confirmed')) {
                errorMsg = 'Email Anda belum dikonfirmasi. Silakan cek inbox email Anda.';
            } else if (result.error?.includes('Too many requests')) {
                errorMsg = 'Terlalu banyak percobaan masuk. Silakan coba lagi nanti.';
            }

            showAlert('Gagal Masuk', errorMsg);
        } catch (e) {
            console.error('Unexpected error in handleLogin:', e);
            setLoading(false);
            showAlert('Kesalahan Sistem', 'Terjadi kesalahan sistem. Periksa koneksi internet Anda.');
        }
    };

    const isFormValid = email.length > 0 && password.length > 0;

    return (
        <AuthLayout
            title="Masuk"
            description="Silakan masuk untuk melanjutkan"
        >
            <View style={styles.form}>
                {/* Email Field */}
                <View style={styles.inputContainer}>
                    <Text style={styles.label}>Email</Text>
                    <GradientBorderView useGlassBackground={true} borderWidth={1.0}>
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
                            />
                        </View>
                    </GradientBorderView>
                </View>

                {/* Password Field */}
                <View style={styles.inputContainer}>
                    <Text style={styles.label}>Password</Text>
                    <GradientBorderView useGlassBackground={true} borderWidth={1.0}>
                        <View style={styles.inputWrapper}>
                            <Ionicons
                                name="lock-closed-outline"
                                size={20}
                                color={colors.neutral.gray400}
                                style={styles.inputIcon}
                            />
                            <TextInput
                                style={styles.input}
                                placeholder="Masukkan password"
                                placeholderTextColor={colors.neutral.gray400}
                                value={password}
                                onChangeText={(text) => {
                                    setPassword(text);
                                    if (error) setError('');
                                }}
                                secureTextEntry={!showPassword}
                                autoCapitalize="none"
                            />
                            <Pressable
                                onPress={() => setShowPassword(!showPassword)}
                                style={styles.visibilityToggle}
                            >
                                <Ionicons
                                    name={showPassword ? "eye-off-outline" : "eye-outline"}
                                    size={20}
                                    color={colors.neutral.gray500}
                                />
                            </Pressable>
                        </View>
                    </GradientBorderView>
                    <Pressable
                        style={styles.forgotPasswordContainer}
                        onPress={() => router.push('/forgot-password/step1')}
                    >
                        <Text style={styles.forgotPasswordText}>Lupa Password?</Text>
                    </Pressable>
                </View>

                {/* Error Message */}
                {error ? (
                    <Text style={styles.errorText}>{error}</Text>
                ) : null}

                {/* Login Button */}
                <GradientBorderView
                    colors={isFormValid ? gradients.primary : ['#D1D5DB', '#D1D5DB']}
                    borderWidth={1.0}
                    style={{ backgroundColor: 'transparent' }}
                    containerStyle={{ marginTop: spacing.md, ...shadows.md }}
                >
                    <Pressable
                        style={[
                            styles.loginButton,
                            !isFormValid && styles.loginButtonDisabled
                        ]}
                        onPress={handleLogin}
                        disabled={!isFormValid || loading}
                    >
                        {loading ? (
                            <ActivityIndicator color="#FFFFFF" />
                        ) : (
                            <Text style={styles.loginButtonText}>Login</Text>
                        )}
                    </Pressable>
                </GradientBorderView>

                {/* Signup Link */}
                <View style={styles.footer}>
                    <Text style={styles.footerText}>Belum punya akun? </Text>
                    <Pressable onPress={() => router.push('/signup/step1')}>
                        <Text style={styles.signupLink}>Daftar Sekarang</Text>
                    </Pressable>
                </View>
            </View>

            <CustomAlertModal
                visible={alertVisible}
                title={alertConfig.title}
                message={alertConfig.message}
                confirmText="OK"
                type="destructive"
                icon="alert-circle-outline"
                onConfirm={() => setAlertVisible(false)}
                onCancel={() => setAlertVisible(false)}
            />
        </AuthLayout>
    );
}

const styles = StyleSheet.create({
    form: {
        marginTop: spacing.sm,
    },
    inputContainer: {
        marginBottom: spacing.lg,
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
        backgroundColor: 'rgba(255, 255, 255, 0.4)',
        borderRadius: borderRadius.lg,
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
    visibilityToggle: {
        padding: spacing.xs,
    },
    errorText: {
        fontSize: typography.fontSizes.sm,
        color: colors.error,
        marginBottom: spacing.md,
        textAlign: 'center',
    },
    loginButton: {
        height: 54,
        alignItems: 'center',
        justifyContent: 'center',
    },
    loginButtonDisabled: {
        backgroundColor: 'rgba(209, 213, 219, 0.3)',
    },
    loginButtonText: {
        fontSize: typography.fontSizes.base,
        fontWeight: typography.fontWeights.bold as any,
        color: colors.neutral.white,
    },
    forgotPasswordContainer: {
        alignSelf: 'flex-end',
        marginTop: spacing.xs,
        padding: spacing.xs,
    },
    forgotPasswordText: {
        fontSize: typography.fontSizes.sm,
        color: colors.primary.purple,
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
    signupLink: {
        fontSize: typography.fontSizes.sm,
        fontWeight: typography.fontWeights.bold as any,
        color: colors.primary.purpleDark,
    },
});
