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
import { GradientBorderView } from '../../components/GradientBorderView';
import { authService } from '../../services/authService';

export default function SignupStep3() {
    const router = useRouter();
    const [password, setPassword] = useState('');
    const [confirmPassword, setConfirmPassword] = useState('');
    const [showPassword, setShowPassword] = useState(false);
    const [showConfirmPassword, setShowConfirmPassword] = useState(false);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');

    const handleNext = async () => {
        if (!password || !confirmPassword) {
            setError('Semua field harus diisi');
            return;
        }

        if (password.length < 8) {
            setError('Password minimal harus 8 karakter');
            return;
        }

        if (password !== confirmPassword) {
            setError('Password dan konfirmasi password tidak cocok');
            return;
        }

        setLoading(true);
        setError('');

        try {
            // Set password with 30-second timeout
            const timeoutPromise = new Promise<{ success: boolean; error?: string }>((resolve) =>
                setTimeout(() => resolve({ success: false, error: 'timeout' }), 10000)
            );

            const result = await Promise.race([
                authService.setPassword(password),
                timeoutPromise
            ]);

            if (result.success) {
                setLoading(false);
                router.push('/signup/step4');
                return;
            }

            // If timeout, proceed anyway (user can reset password via email)
            if (result.error === 'timeout') {
                console.warn('Password update timed out, proceeding anyway...');
                setLoading(false);
                router.push('/signup/step4');
                return;
            }

            // Actual error
            setError(result.error || 'Gagal mengatur password');
            setLoading(false);
        } catch (err: any) {
            console.error('Password error:', err);
            setError('Gagal menyimpan password. Silakan coba lagi.');
            setLoading(false);
        }
    };

    const isFormValid = password.length >= 8 && confirmPassword.length >= 8 && password === confirmPassword;

    return (
        <AuthLayout
            title="Daftar - Buat Password"
            description="Buat password yang aman untuk melindungi akun Anda"
            step={3}
            totalSteps={4}
        >
            <View style={styles.form}>
                <View style={styles.inputContainer}>
                    <Text style={styles.label}>Password</Text>
                    <GradientBorderView useGlassBackground={true}>
                        <View style={styles.inputWrapper}>
                            <Ionicons
                                name="lock-closed-outline"
                                size={20}
                                color={colors.neutral.gray400}
                                style={styles.inputIcon}
                            />
                            <TextInput
                                style={styles.input}
                                placeholder="Buat password"
                                placeholderTextColor={colors.neutral.gray400}
                                value={password}
                                onChangeText={(text) => {
                                    setPassword(text);
                                    if (error) setError('');
                                }}
                                secureTextEntry={!showPassword}
                                autoCapitalize="none"
                            />
                            <Pressable onPress={() => setShowPassword(!showPassword)} style={styles.visibilityToggle}>
                                <Ionicons
                                    name={showPassword ? "eye-off-outline" : "eye-outline"}
                                    size={20}
                                    color={colors.neutral.gray500}
                                />
                            </Pressable>
                        </View>
                    </GradientBorderView>
                </View>

                <View style={styles.inputContainer}>
                    <Text style={styles.label}>Konfirmasi Password</Text>
                    <GradientBorderView useGlassBackground={true}>
                        <View style={styles.inputWrapper}>
                            <Ionicons
                                name="lock-closed-outline"
                                size={20}
                                color={colors.neutral.gray400}
                                style={styles.inputIcon}
                            />
                            <TextInput
                                style={styles.input}
                                placeholder="Ulangi password"
                                placeholderTextColor={colors.neutral.gray400}
                                value={confirmPassword}
                                onChangeText={(text) => {
                                    setConfirmPassword(text);
                                    if (error) setError('');
                                }}
                                secureTextEntry={!showConfirmPassword}
                                autoCapitalize="none"
                            />
                            <Pressable onPress={() => setShowConfirmPassword(!showConfirmPassword)} style={styles.visibilityToggle}>
                                <Ionicons
                                    name={showConfirmPassword ? "eye-off-outline" : "eye-outline"}
                                    size={20}
                                    color={colors.neutral.gray500}
                                />
                            </Pressable>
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
                        onPress={handleNext}
                        disabled={!isFormValid || loading}
                    >
                        {loading ? (
                            <ActivityIndicator color="#FFFFFF" />
                        ) : (
                            <Text style={styles.buttonText}>Selanjutnya</Text>
                        )}
                    </Pressable>
                </GradientBorderView>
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
    visibilityToggle: { padding: spacing.xs },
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
});
