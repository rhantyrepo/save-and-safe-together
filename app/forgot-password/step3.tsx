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

export default function ForgotPasswordStep3() {
    const router = useRouter();
    const { mode } = useLocalSearchParams<{ mode?: string }>();
    const isChangePassword = mode === 'change';
    const [password, setPassword] = useState('');
    const [confirmPassword, setConfirmPassword] = useState('');
    const [showPassword, setShowPassword] = useState(false);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');

    const handleResetPassword = async () => {
        if (password.length < 6) {
            setError('Password minimal 6 karakter');
            return;
        }
        if (password !== confirmPassword) {
            setError('Konfirmasi password tidak cocok');
            return;
        }

        setLoading(true);
        setError('');

        console.log('Attempting to update password...');
        try {
            const result = await authService.updatePassword(password);
            console.log('Update password result:', result);

            setLoading(false);

            if (result.success) {
                await AsyncStorage.removeItem('recovery_email');
                router.replace('/(tabs)/dashboard');
            } else {
                setError(result.error || 'Gagal reset password. Silakan coba lagi.');
            }
        } catch (e) {
            console.error('Unexpected error in handleResetPassword:', e);
            setLoading(false);
            setError('Terjadi kesalahan tidak terduga.');
        }
    };

    const isFormValid = password.length >= 6 && password === confirmPassword;

    return (
        <AuthLayout
            title={isChangePassword ? "Password Baru" : "Buat Password Baru"}
            description={isChangePassword ? "Masukkan password baru untuk akun Anda" : "Buat password baru untuk akun Anda"}
            step={3}
            totalSteps={3}
        >
            <View style={styles.form}>
                <View style={styles.inputContainer}>
                    <Text style={styles.label}>Password Baru</Text>
                    <View style={styles.inputWrapper}>
                        <Ionicons
                            name="lock-closed-outline"
                            size={20}
                            color={colors.neutral.gray400}
                            style={styles.inputIcon}
                        />
                        <TextInput
                            style={styles.input}
                            placeholder="Minimal 6 karakter"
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
                </View>

                <View style={styles.inputContainer}>
                    <Text style={styles.label}>Konfirmasi Password</Text>
                    <View style={styles.inputWrapper}>
                        <Ionicons
                            name="lock-closed-outline"
                            size={20}
                            color={colors.neutral.gray400}
                            style={styles.inputIcon}
                        />
                        <TextInput
                            style={styles.input}
                            placeholder="Ulangi password baru"
                            placeholderTextColor={colors.neutral.gray400}
                            value={confirmPassword}
                            onChangeText={(text) => {
                                setConfirmPassword(text);
                                if (error) setError('');
                            }}
                            secureTextEntry={!showPassword}
                            autoCapitalize="none"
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
                    onPress={handleResetPassword}
                    disabled={!isFormValid || loading}
                >
                    {loading ? (
                        <ActivityIndicator color="#FFFFFF" />
                    ) : (
                        <Text style={styles.buttonText}>{isChangePassword ? "Ubah Password" : "Reset Password & Masuk"}</Text>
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
    visibilityToggle: {
        padding: spacing.xs,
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
        borderRadius: borderRadius.lg,
        alignItems: 'center',
        justifyContent: 'center',
        marginTop: spacing.sm,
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
