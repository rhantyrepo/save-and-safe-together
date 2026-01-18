import React, { useState } from 'react';
import { View, Text, StyleSheet, TextInput, ActivityIndicator, Pressable, KeyboardAvoidingView, Platform } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import Ionicons from '@expo/vector-icons/Ionicons';

import { CustomModal } from './CustomModal';
import { colors, spacing, typography, borderRadius, gradients, shadows } from '../constants/theme';
import { authService } from '../services/authService';

interface ChangeEmailModalProps {
    visible: boolean;
    onClose: () => void;
    currentEmail: string;
    onSuccess: () => void;
}

export const ChangeEmailModal = ({ visible, onClose, currentEmail, onSuccess }: ChangeEmailModalProps) => {
    const [step, setStep] = useState<'password' | 'email'>('password');
    const [password, setPassword] = useState('');
    const [newEmail, setNewEmail] = useState('');
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');
    const [showPassword, setShowPassword] = useState(false);

    const handleClose = () => {
        setStep('password');
        setPassword('');
        setNewEmail('');
        setError('');
        onClose();
    };

    const handleVerifyPassword = async () => {
        if (!password.trim()) {
            setError('Masukkan password Anda');
            return;
        }

        setLoading(true);
        setError('');
        const result = await authService.verifyPassword(currentEmail, password);
        setLoading(false);

        if (result.success) {
            setStep('email');
        } else {
            setError(result.error || 'Password salah');
        }
    };

    const handleUpdateEmail = async () => {
        if (!newEmail.trim()) {
            setError('Masukkan email baru');
            return;
        }

        if (!/\S+@\S+\.\S+/.test(newEmail)) {
            setError('Format email tidak valid');
            return;
        }

        if (newEmail === currentEmail) {
            setError('Email baru harus berbeda');
            return;
        }

        setLoading(true);
        setError('');
        const result = await authService.updateEmail(newEmail);
        setLoading(false);

        if (result.success) {
            onSuccess();
            handleClose();
        } else {
            setError(result.error || 'Gagal mengubah email');
        }
    };

    return (
        <CustomModal visible={visible} onClose={handleClose} title="Ubah Email">
            <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
                {step === 'password' ? (
                    <View>
                        <Text style={styles.description}>
                            Untuk keamanan, masukkan password akun Anda saat ini.
                        </Text>

                        <View style={styles.inputContainer}>
                            <TextInput
                                style={styles.input}
                                placeholder="Password saat ini"
                                placeholderTextColor={colors.neutral.gray400}
                                value={password}
                                onChangeText={setPassword}
                                secureTextEntry={!showPassword}
                                autoCapitalize="none"
                            />
                            <Pressable onPress={() => setShowPassword(!showPassword)} style={styles.eyeButton}>
                                <Ionicons name={showPassword ? 'eye-off-outline' : 'eye-outline'} size={20} color={colors.neutral.gray500} />
                            </Pressable>
                        </View>

                        {error ? <Text style={styles.errorText}>{error}</Text> : null}

                        <Pressable onPress={handleVerifyPassword} disabled={loading}>
                            <LinearGradient colors={gradients.primary} style={styles.button}>
                                {loading ? (
                                    <ActivityIndicator color={colors.neutral.white} />
                                ) : (
                                    <Text style={styles.buttonText}>Lanjutkan</Text>
                                )}
                            </LinearGradient>
                        </Pressable>
                    </View>
                ) : (
                    <View>
                        <Text style={styles.description}>
                            Masukkan alamat email baru Anda.
                        </Text>

                        <View style={styles.inputContainer}>
                            <TextInput
                                style={styles.input}
                                placeholder="Email baru"
                                placeholderTextColor={colors.neutral.gray400}
                                value={newEmail}
                                onChangeText={setNewEmail}
                                keyboardType="email-address"
                                autoCapitalize="none"
                            />
                        </View>

                        {error ? <Text style={styles.errorText}>{error}</Text> : null}

                        <Pressable onPress={handleUpdateEmail} disabled={loading}>
                            <LinearGradient colors={gradients.primary} style={styles.button}>
                                {loading ? (
                                    <ActivityIndicator color={colors.neutral.white} />
                                ) : (
                                    <Text style={styles.buttonText}>Simpan Email Baru</Text>
                                )}
                            </LinearGradient>
                        </Pressable>
                    </View>
                )}
            </KeyboardAvoidingView>
        </CustomModal>
    );
};

const styles = StyleSheet.create({
    description: {
        fontSize: typography.fontSizes.sm,
        color: colors.neutral.gray600,
        textAlign: 'center',
        marginBottom: spacing.lg,
    },
    inputContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: colors.neutral.gray100,
        borderRadius: borderRadius.lg,
        marginBottom: spacing.md,
    },
    input: {
        flex: 1,
        paddingHorizontal: spacing.md,
        paddingVertical: spacing.md,
        fontSize: typography.fontSizes.base,
        color: colors.neutral.gray900,
    },
    eyeButton: {
        padding: spacing.md,
    },
    errorText: {
        color: colors.error,
        fontSize: typography.fontSizes.sm,
        textAlign: 'center',
        marginBottom: spacing.sm,
    },
    button: {
        paddingVertical: spacing.md,
        borderRadius: borderRadius.lg,
        alignItems: 'center',
        marginTop: spacing.sm,
    },
    buttonText: {
        color: colors.neutral.white,
        fontSize: typography.fontSizes.base,
        fontWeight: typography.fontWeights.bold as any,
    },
});
