import React, { useState } from 'react';
import {
    View,
    Text,
    StyleSheet,
    TextInput,
    Pressable,
    ActivityIndicator,
    ScrollView
} from 'react-native';
import { useRouter } from 'expo-router';
import Ionicons from '@expo/vector-icons/Ionicons';
import { useRef } from 'react';
import { useApp } from '../../context/AppContext';
import { AuthLayout } from '../../components/AuthLayout';
import { colors, spacing, typography, borderRadius, shadows, gradients } from '../../constants/theme';
import { profileService } from '../../services/profileService';
import { DatePicker } from '../../components/DatePicker';
import { PaymentProviderDropdown } from '../../components/PaymentProviderDropdown';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { GradientBorderView } from '../../components/GradientBorderView';

export default function SignupStep4() {
    const { refreshProfile } = useApp();
    const router = useRouter();
    const [name, setName] = useState('');
    const [username, setUsername] = useState('');
    const [dob, setDob] = useState<Date | null>(null);
    const [gender, setGender] = useState<'Laki-laki' | 'Perempuan'>('Laki-laki');
    const [paymentMethods, setPaymentMethods] = useState<Array<{
        type: 'bank' | 'ewallet';
        provider: string;
        accountNumber: string;
        accountName: string;
    }>>([{ type: 'bank', provider: '', accountNumber: '', accountName: '' }]);

    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');
    const [isUsernameValid, setIsUsernameValid] = useState<boolean | null>(null);
    const [isCheckingUsername, setIsCheckingUsername] = useState(false);

    // Debounce timer ref
    const usernameCheckTimeout = useRef<NodeJS.Timeout | null>(null);

    const checkUsername = async (text: string) => {
        if (text.length < 3) {
            setIsUsernameValid(null);
            setIsCheckingUsername(false);
            return;
        }

        setIsCheckingUsername(true);
        setIsUsernameValid(null); // Reset status while checking

        try {
            const available = await profileService.checkUsernameAvailability(text);
            setIsUsernameValid(available);
        } catch (err) {
            console.log('Error checking username', err);
            // Default to valid if check fails to avoid blocking user
            setIsUsernameValid(true);
        } finally {
            setIsCheckingUsername(false);
        }
    };

    // Wrapper to handle debounce
    const handleUsernameChange = (text: string) => {
        const cleanText = text.toLowerCase().replace(/[^a-z0-9_]/g, '');
        setUsername(cleanText);
        if (error) setError('');

        if (usernameCheckTimeout.current) {
            clearTimeout(usernameCheckTimeout.current);
        }

        if (cleanText.length >= 3) {
            usernameCheckTimeout.current = setTimeout(() => {
                checkUsername(cleanText);
            }, 500); // 500ms debounce
        } else {
            setIsUsernameValid(null);
            setIsCheckingUsername(false);
        }
    };

    const addPaymentMethod = () => {
        setPaymentMethods([
            ...paymentMethods,
            { type: 'bank', provider: '', accountNumber: '', accountName: '' }
        ]);
    };

    const removePaymentMethod = (index: number) => {
        if (paymentMethods.length > 1) {
            setPaymentMethods(paymentMethods.filter((_, i) => i !== index));
        }
    };

    // Sanitize account number to only allow digits
    const updatePaymentMethod = (index: number, updates: any) => {
        const newMethods = [...paymentMethods];

        // If updating account number, sanitize input
        if (updates.accountNumber !== undefined) {
            updates.accountNumber = updates.accountNumber.replace(/[^0-9]/g, '');
        }

        newMethods[index] = { ...newMethods[index], ...updates };
        setPaymentMethods(newMethods);
    };

    const handleComplete = async () => {
        const isComplete = name && username && dob && paymentMethods.every(m => m.provider && m.accountNumber && m.accountName);

        if (!isComplete) {
            setError('Semua field harus diisi');
            return;
        }

        if (isUsernameValid === false) {
            setError('Username sudah digunakan');
            return;
        }

        // Check for duplicate payment methods
        const paymentSignatures = new Set();
        for (const method of paymentMethods) {
            const signature = `${method.provider}-${method.accountNumber}`;
            if (paymentSignatures.has(signature)) {
                setError(`Metode pembayaran ganda: ${method.provider} - ${method.accountNumber}`);
                return;
            }
            paymentSignatures.add(signature);
        }

        setLoading(true);
        setError('');

        // Get user ID from storage (saved in Step 2)
        const userId = await AsyncStorage.getItem('signup_user_id');

        if (!userId) {
            setError('Sesi kedaluwarsa. Silakan mulai dari awal.');
            setLoading(false);
            return;
        }

        // CRITICAL: Save profile data locally FIRST (works even if network fails)
        const localProfile = {
            id: userId,
            full_name: name,
            username: username,
            date_of_birth: dob?.toISOString().split('T')[0] || '',
            gender: gender,
        };
        await AsyncStorage.setItem('cached_user_profile', JSON.stringify(localProfile));
        console.log('[Step4] Saved profile to local storage');

        // Try to save to Supabase (with timeout, but continue even if fails)
        const doSaveProfile = async () => {
            await profileService.updateProfile(userId, {
                full_name: name,
                username: username,
                date_of_birth: dob?.toISOString().split('T')[0] || '',
                gender: gender,
            });

            for (const method of paymentMethods) {
                if (!method.provider) continue;
                await profileService.addPaymentMethod(userId, {
                    provider: method.provider,
                    account_number: method.accountNumber,
                    account_name: method.accountName,
                    type: method.type,
                });
            }
        };

        try {
            await Promise.race([
                doSaveProfile(),
                new Promise((_, reject) => setTimeout(() => reject(new Error('timeout')), 15000))
            ]);
            console.log('[Step4] Profile saved to Supabase!');
        } catch (err: any) {
            console.warn('[Step4] Supabase save failed/timed out, but local save is OK');
        }

        // Don't clear signup_user_id yet - AppContext needs it
        await AsyncStorage.removeItem('signup_email');

        // FORCE AppContext to refresh user data from the cache we just saved
        // This ensures the Dashboard sees the real name immediately
        console.log('[Step4] Refreshing AppContext profile...');
        await refreshProfile(userId);

        setLoading(false);
        router.replace('/(tabs)/dashboard');
    };

    const isFormValid = name.length > 0 && username.length > 0 && dob !== null && paymentMethods.every(m => m.provider.length > 0 && m.accountNumber.length > 0 && m.accountName.length > 0);

    return (
        <AuthLayout
            title="Lengkapi Profil"
            description="Lengkapi identitas Anda untuk memudahkan proses transaksi"
            step={4}
            totalSteps={4}
        >
            <ScrollView showsVerticalScrollIndicator={false} style={styles.form}>
                {/* Username Field */}
                <View style={styles.inputContainer}>
                    <Text style={styles.label}>Username</Text>
                    <GradientBorderView useGlassBackground={true}>
                        <View style={styles.inputWrapper}>
                            <Ionicons name="at-outline" size={20} color={colors.neutral.gray400} style={styles.inputIcon} />
                            <TextInput
                                style={styles.input}
                                placeholder="Buat username unik"
                                placeholderTextColor={colors.neutral.gray400}
                                value={username}
                                onChangeText={handleUsernameChange}
                                autoCapitalize="none"
                            />
                            {isCheckingUsername ? (
                                <ActivityIndicator size="small" color={colors.primary.purple} />
                            ) : isUsernameValid === true ? (
                                <Ionicons name="checkmark-circle" size={20} color={colors.success} />
                            ) : isUsernameValid === false ? (
                                <Ionicons name="close-circle" size={20} color={colors.error} />
                            ) : null}
                        </View>
                        {isUsernameValid === false && (
                            <Text style={[styles.errorText, { textAlign: 'left', marginTop: 4, marginLeft: 4 }]}>
                                Username sudah digunakan
                            </Text>
                        )}
                    </GradientBorderView>
                </View>

                {/* Full Name Field */}
                <View style={styles.inputContainer}>
                    <Text style={styles.label}>Nama Lengkap</Text>
                    <GradientBorderView useGlassBackground={true}>
                        <View style={styles.inputWrapper}>
                            <Ionicons name="person-outline" size={20} color={colors.neutral.gray400} style={styles.inputIcon} />
                            <TextInput
                                style={styles.input}
                                placeholder="Masukkan nama lengkap"
                                placeholderTextColor={colors.neutral.gray400}
                                value={name}
                                onChangeText={(text) => {
                                    setName(text);
                                    if (error) setError('');
                                }}
                            />
                        </View>
                    </GradientBorderView>
                </View>

                {/* Date of Birth Field */}
                <View style={styles.inputContainer}>
                    <DatePicker
                        label="Tanggal Lahir"
                        value={dob as Date}
                        onChange={(date) => {
                            setDob(date);
                            if (error) setError('');
                        }}
                    />
                </View>

                {/* Gender Field */}
                <View style={styles.inputContainer}>
                    <Text style={styles.label}>Jenis Kelamin</Text>
                    <View style={styles.genderContainer}>
                        {(['Laki-laki', 'Perempuan'] as const).map((item) => (
                            <GradientBorderView
                                key={item}
                                colors={gender === item ? gradients.primary : ['rgba(255,255,255,0.2)', 'rgba(255,255,255,0.2)']}
                                style={{ backgroundColor: 'transparent' }}
                                containerStyle={{ flex: 1 }}
                            >
                                <Pressable
                                    style={[styles.genderOption, gender === item && styles.genderOptionActive]}
                                    onPress={() => setGender(item)}
                                >
                                    <Ionicons
                                        name={item === 'Laki-laki' ? 'man-outline' : 'woman-outline'}
                                        size={20}
                                        color={gender === item ? colors.neutral.white : colors.neutral.gray700}
                                    />
                                    <Text style={[styles.genderText, gender === item && styles.genderTextActive]}>{item}</Text>
                                </Pressable>
                            </GradientBorderView>
                        ))}
                    </View>
                </View>

                {/* Payment Methods Section */}
                <View style={styles.sectionHeader}>
                    <Text style={styles.label}>Metode Pembayaran</Text>
                    <Pressable onPress={addPaymentMethod}>
                        <Text style={styles.addMethodText}>+ Tambah</Text>
                    </Pressable>
                </View>
                <Text style={styles.description}>Digunakan untuk kontribusi dan pencairan dana</Text>

                {paymentMethods.map((method, index) => (
                    <GradientBorderView
                        key={index}
                        borderWidth={0.8}
                        colors={gradients.primary}
                        useGlassBackground={true}
                        containerStyle={{ marginBottom: spacing.md }}
                    >
                        <View style={styles.methodCard}>
                            <View style={styles.methodHeader}>
                                <Text style={styles.methodTitle}>Metode {index + 1}</Text>
                                {paymentMethods.length > 1 && (
                                    <Pressable onPress={() => removePaymentMethod(index)}>
                                        <Ionicons name="trash-outline" size={18} color={colors.error} />
                                    </Pressable>
                                )}
                            </View>

                            <View style={styles.paymentTypeRow}>
                                <GradientBorderView
                                    colors={method.type === 'bank' ? gradients.primary : ['transparent', 'transparent']}
                                    borderWidth={0.5}
                                    style={{ backgroundColor: 'transparent' }}
                                    containerStyle={{ flex: 1 }}
                                >
                                    <Pressable
                                        style={[styles.paymentTypeBtn, method.type === 'bank' && styles.paymentTypeBtnActive]}
                                        onPress={() => updatePaymentMethod(index, { type: 'bank' })}
                                    >
                                        <Text style={[styles.paymentTypeText, method.type === 'bank' && styles.paymentTypeTextActive]}>Bank</Text>
                                    </Pressable>
                                </GradientBorderView>
                                <GradientBorderView
                                    colors={method.type === 'ewallet' ? gradients.primary : ['transparent', 'transparent']}
                                    borderWidth={0.5}
                                    style={{ backgroundColor: 'transparent' }}
                                    containerStyle={{ flex: 1 }}
                                >
                                    <Pressable
                                        style={[styles.paymentTypeBtn, method.type === 'ewallet' && styles.paymentTypeBtnActive]}
                                        onPress={() => updatePaymentMethod(index, { type: 'ewallet' })}
                                    >
                                        <Text style={[styles.paymentTypeText, method.type === 'ewallet' && styles.paymentTypeTextActive]}>E-Wallet</Text>
                                    </Pressable>
                                </GradientBorderView>
                            </View>

                            <View style={{ marginTop: spacing.sm }}>
                                <GradientBorderView useGlassBackground={true} borderWidth={1.0}>
                                    <PaymentProviderDropdown
                                        value={method.provider}
                                        onSelect={(val) => updatePaymentMethod(index, { provider: val })}
                                        placeholder={method.type === 'bank' ? "Pilih Bank" : "Pilih E-Wallet"}
                                        type={method.type}
                                    />
                                </GradientBorderView>
                            </View>

                            <View style={{ marginTop: spacing.sm }}>
                                <GradientBorderView useGlassBackground={true} borderWidth={1.0}>
                                    <View style={styles.inputWrapper}>
                                        <TextInput
                                            style={styles.input}
                                            placeholder={method.type === 'bank' ? "Nomor Rekening" : "Nomor HP / Akun"}
                                            placeholderTextColor={colors.neutral.gray400}
                                            value={method.accountNumber}
                                            onChangeText={(text) => updatePaymentMethod(index, { accountNumber: text })}
                                            keyboardType="numeric"
                                        />
                                    </View>
                                </GradientBorderView>
                            </View>

                            <View style={{ marginTop: spacing.sm }}>
                                <GradientBorderView useGlassBackground={true} borderWidth={1.0}>
                                    <View style={styles.inputWrapper}>
                                        <TextInput
                                            style={styles.input}
                                            placeholder="Nama Pemilik Rekening"
                                            placeholderTextColor={colors.neutral.gray400}
                                            value={method.accountName}
                                            onChangeText={(text) => updatePaymentMethod(index, { accountName: text })}
                                        />
                                    </View>
                                </GradientBorderView>
                            </View>
                        </View>
                    </GradientBorderView>
                ))}

                {error ? <Text style={styles.errorText}>{error}</Text> : null}

                <GradientBorderView
                    colors={isFormValid ? gradients.primary : ['#D1D5DB', '#D1D5DB']}
                    style={{ backgroundColor: 'transparent' }}
                    containerStyle={{ marginTop: spacing.md, ...shadows.md }}
                >
                    <Pressable
                        style={[styles.button, !isFormValid && styles.buttonDisabled]}
                        onPress={handleComplete}
                        disabled={!isFormValid || loading}
                    >
                        {loading ? (
                            <ActivityIndicator color="#FFFFFF" />
                        ) : (
                            <Text style={styles.buttonText}>Selesai</Text>
                        )}
                    </Pressable>
                </GradientBorderView>

                <View style={{ height: 40 }} />
            </ScrollView>
        </AuthLayout>
    );
}

const styles = StyleSheet.create({
    form: { marginTop: spacing.sm },
    inputContainer: { marginBottom: spacing.lg },
    label: {
        fontSize: typography.fontSizes.sm,
        fontWeight: typography.fontWeights.semibold as any,
        color: colors.neutral.gray700,
        marginBottom: spacing.xs,
        marginLeft: 4,
    },
    description: {
        fontSize: typography.fontSizes.xs,
        color: colors.neutral.gray500,
        marginBottom: spacing.sm,
        marginLeft: 4,
    },
    inputWrapper: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: 'rgba(255, 255, 255, 0.4)',
        borderRadius: borderRadius.lg,
        paddingHorizontal: spacing.md,
        height: 50,
    },
    inputIcon: { marginRight: spacing.sm },
    input: {
        flex: 1,
        height: 50,
        fontSize: typography.fontSizes.base,
        color: colors.neutral.gray900,
    },
    genderContainer: {
        flexDirection: 'row',
        gap: spacing.md,
    },
    genderOption: {
        flex: 1,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: 'rgba(255, 255, 255, 0.4)',
        borderRadius: borderRadius.lg,
        paddingVertical: spacing.md,
        gap: spacing.sm,
    },
    genderOptionActive: { backgroundColor: colors.primary.purple },
    genderText: {
        fontSize: typography.fontSizes.sm,
        fontWeight: typography.fontWeights.semibold as any,
        color: colors.neutral.gray800,
    },
    genderTextActive: { color: colors.neutral.white },
    sectionHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginTop: spacing.md,
    },
    addMethodText: {
        fontSize: typography.fontSizes.sm,
        color: colors.primary.purple,
        fontWeight: typography.fontWeights.bold as any,
    },
    methodCard: {
        backgroundColor: 'rgba(255, 255, 255, 0.4)',
        padding: spacing.md,
    },
    methodHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: spacing.sm,
    },
    methodTitle: {
        fontSize: typography.fontSizes.sm,
        fontWeight: typography.fontWeights.bold as any,
        color: colors.neutral.gray600,
    },
    paymentTypeRow: {
        flexDirection: 'row',
        gap: spacing.sm,
        marginBottom: spacing.xs,
    },
    paymentTypeBtn: {
        flex: 1,
        paddingVertical: spacing.xs,
        alignItems: 'center',
        borderRadius: borderRadius.md,
        backgroundColor: colors.neutral.gray100,
    },
    paymentTypeBtnActive: { backgroundColor: colors.primary.purple },
    paymentTypeText: {
        fontSize: typography.fontSizes.xs,
        color: colors.neutral.gray600,
    },
    paymentTypeTextActive: {
        color: colors.neutral.white,
        fontWeight: typography.fontWeights.bold as any,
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
});
