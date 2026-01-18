import React, { useState, useEffect, useRef } from 'react';
import {
    View,
    Text,
    StyleSheet,
    TextInput,
    Pressable,
    ActivityIndicator,
    ScrollView,
    Alert,
    Image
} from 'react-native';
import { useRouter } from 'expo-router';
import Ionicons from '@expo/vector-icons/Ionicons';
import * as ImagePicker from 'expo-image-picker';
import { useApp } from '../context/AppContext';
import { AuthLayout } from '../components/AuthLayout';
import { colors, spacing, typography, borderRadius, shadows, gradients } from '../constants/theme';
import { profileService } from '../services/profileService';
import { DatePicker } from '../components/DatePicker';
import { PaymentProviderDropdown } from '../components/PaymentProviderDropdown';
import { GradientBorderView } from '../components/GradientBorderView';
import { Avatar } from '../components/Avatar';

export default function EditProfilePage() {
    const { user, refreshProfile } = useApp();
    const router = useRouter();

    // Form State
    const [name, setName] = useState('');
    const [username, setUsername] = useState('');
    const [dob, setDob] = useState<Date | null>(null);
    const [gender, setGender] = useState<'Laki-laki' | 'Perempuan'>('Laki-laki');
    const [avatarUri, setAvatarUri] = useState<string | undefined>(undefined);
    const [newAvatarSelected, setNewAvatarSelected] = useState(false);

    // Payment Methods State
    const [paymentMethods, setPaymentMethods] = useState<Array<{
        id?: string;
        type: 'bank' | 'ewallet';
        provider: string;
        accountNumber: string;
        accountName: string;
    }>>([]);

    // UI State
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');
    const [isUsernameValid, setIsUsernameValid] = useState<boolean | null>(true);
    const [isCheckingUsername, setIsCheckingUsername] = useState(false);
    const usernameCheckTimeout = useRef<NodeJS.Timeout | null>(null);

    // Initialize with user data
    useEffect(() => {
        if (user) {
            setName(user.name);
            setUsername(user.username || '');
            setGender((user.gender as 'Laki-laki' | 'Perempuan') || 'Laki-laki');
            setAvatarUri(user.avatar_url);

            // Handle DOB safely
            if (user.age) {
                // Approximate or store actual DOB if available in context? 
                // Context user object currently has 'age'. 
                // We might need to fetch full profile to get DOB if context doesn't have it.
                // For now, let's leave DOB null if not explicitly in context or fetch it.
                // Ideally, we fetch the full profile on mount to ensure we have everything.
                loadFullProfile();
            } else {
                loadFullProfile();
            }
        }
    }, [user]);

    const loadFullProfile = async () => {
        if (!user?.id) return;
        try {
            const profile = await profileService.getProfile(user.id);
            if (profile) {
                setName(profile.full_name);
                setUsername(profile.username || '');
                setGender((profile.gender as 'Laki-laki' | 'Perempuan') || 'Laki-laki');
                if (profile.date_of_birth) {
                    setDob(new Date(profile.date_of_birth));
                }
                setAvatarUri(profile.avatar_url || undefined);
            }
            // Load payment methods
            const methods = await profileService.getPaymentMethods(user.id);
            if (methods) {
                setPaymentMethods(methods.map(m => ({
                    id: m.id,
                    type: (m.type as 'bank' | 'ewallet') || 'bank',
                    provider: m.provider,
                    accountNumber: m.account_number,
                    accountName: m.account_name || ''
                })));
            }
        } catch (err) {
            console.error('Failed to load full profile', err);
        }
    };

    // Username Checking Logic (Same as Step 4)
    const checkUsername = async (text: string) => {
        // If username hasn't changed from current, it's valid
        if (user && text === user.username) {
            setIsUsernameValid(true);
            setIsCheckingUsername(false);
            return;
        }

        if (text.length < 3) {
            setIsUsernameValid(null);
            setIsCheckingUsername(false);
            return;
        }

        setIsCheckingUsername(true);
        setIsUsernameValid(null);

        try {
            const available = await profileService.checkUsernameAvailability(text, user?.id);
            setIsUsernameValid(available);
        } catch (err) {
            console.log('Error checking username', err);
            setIsUsernameValid(true);
        } finally {
            setIsCheckingUsername(false);
        }
    };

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
            }, 500);
        } else {
            setIsUsernameValid(null);
            setIsCheckingUsername(false);
        }
    };

    // Avatar Logic
    const pickImage = async () => {
        let result = await ImagePicker.launchImageLibraryAsync({
            mediaTypes: ImagePicker.MediaTypeOptions.Images,
            allowsEditing: true,
            aspect: [1, 1],
            quality: 0.5,
        });

        if (!result.canceled) {
            setAvatarUri(result.assets[0].uri);
            setNewAvatarSelected(true);
        }
    };

    // Payment Methods Logic
    const addPaymentMethod = () => {
        setPaymentMethods([
            ...paymentMethods,
            { type: 'bank', provider: '', accountNumber: '', accountName: '' }
        ]);
    };

    const removePaymentMethod = async (index: number) => {
        const method = paymentMethods[index];
        if (method.id) {
            // It's an existing method, we might want to delete it from server or just mark for deletion?
            // For simplicity in this edit form, maybe we delete immediately with confirmation?
            // OR we just remove from state and handle diff on save.
            // Let's remove from state for now, but if it has an ID, we'll need to know to delete it.
            // Actually, simplest UX: Alert "Delete this method?" -> Delete API -> Refresh list.
            Alert.alert(
                "Hapus Metode Pembayaran",
                "Anda yakin ingin menghapus metode pembayaran ini?",
                [
                    { text: "Batal", style: "cancel" },
                    {
                        text: "Hapus",
                        style: 'destructive',
                        onPress: async () => {
                            await profileService.deletePaymentMethod(method.id!);
                            const newMethods = paymentMethods.filter((_, i) => i !== index);
                            setPaymentMethods(newMethods);
                        }
                    }
                ]
            );
        } else {
            // Not saved yet, just remove from UI
            const newMethods = paymentMethods.filter((_, i) => i !== index);
            setPaymentMethods(newMethods);
        }
    };

    const updatePaymentMethod = (index: number, updates: any) => {
        const newMethods = [...paymentMethods];

        // If updating account number, sanitize input
        if (updates.accountNumber !== undefined) {
            updates.accountNumber = updates.accountNumber.replace(/[^0-9]/g, '');
        }

        newMethods[index] = { ...newMethods[index], ...updates };
        setPaymentMethods(newMethods);
    };

    const handleSave = async () => {
        if (!user?.id) return;

        if (!name || !username) {
            setError('Nama dan Username harus diisi');
            return;
        }

        if (isUsernameValid === false) {
            setError('Username sudah digunakan');
            return;
        }

        // Validate payments
        const paymentSignatures = new Set();
        for (const method of paymentMethods) {
            if (!method.provider || !method.accountNumber || !method.accountName) {
                // Skip incomplete new methods or show error?
                if (!method.id) continue; // Skip incomplete new ones
            }

            const signature = `${method.provider}-${method.accountNumber}`;
            if (paymentSignatures.has(signature)) {
                setError(`Metode pembayaran ganda: ${method.provider} - ${method.accountNumber}`);
                return;
            }
            paymentSignatures.add(signature);
        }

        setLoading(true);
        setError('');

        try {
            let uploadedAvatarUrl = user.avatar_url;

            // Upload new avatar if selected
            if (newAvatarSelected && avatarUri) {
                const url = await profileService.uploadAvatar(user.id, avatarUri);
                if (url) {
                    uploadedAvatarUrl = url;
                }
            }

            // Update Profile
            await profileService.updateProfile(user.id, {
                full_name: name,
                username: username,
                date_of_birth: dob?.toISOString().split('T')[0],
                gender: gender,
                avatar_url: uploadedAvatarUrl
            });

            // Update / Add Payment Methods
            // We only handle ADDING or DELETING (delete handled above). 
            // What about editing existing? Simple way: Delete and Add new, or Update.
            // Let's try to Update if ID exists, Add if not.
            for (const method of paymentMethods) {
                if (!method.provider || !method.accountNumber) continue;

                if (method.id) {
                    await profileService.updatePaymentMethod(method.id, {
                        provider: method.provider,
                        account_number: method.accountNumber,
                        account_name: method.accountName,
                        type: method.type
                    });
                } else {
                    await profileService.addPaymentMethod(user.id, {
                        provider: method.provider,
                        account_number: method.accountNumber,
                        account_name: method.accountName,
                        type: method.type
                    });
                }
            }

            await refreshProfile();
            router.back();
            // Or router.replace('/(tabs)/profile'); 

        } catch (err) {
            console.error(err);
            setError('Gagal menyimpan profil');
        } finally {
            setLoading(false);
        }
    };

    return (
        <View style={{ flex: 1, backgroundColor: '#F3E8FF' }}>
            {/* Global Header handles the top bar now */}

            <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ padding: spacing.md, paddingBottom: 100 }}>
                {/* Avatar Section */}
                <View style={[styles.avatarContainer, { marginTop: spacing.md }]}>
                    <Pressable onPress={pickImage} style={styles.avatarWrapper}>
                        <Avatar
                            avatarUrl={avatarUri || user?.avatar_url}
                            name={name || user?.name || '?'}
                            size={100}
                        />
                        <View style={styles.editIconBadge}>
                            <Ionicons name="camera" size={16} color={colors.neutral.white} />
                        </View>
                    </Pressable>
                    <Text style={styles.changePhotoText}>Ubah Foto Profil</Text>
                </View>

                {/* Username Field */}
                <View style={styles.inputContainer}>
                    <Text style={styles.label}>Username</Text>
                    <GradientBorderView useGlassBackground={true}>
                        <View style={styles.inputWrapper}>
                            <Ionicons name="at-outline" size={20} color={colors.neutral.gray500} style={styles.inputIcon} />
                            <TextInput
                                style={styles.input}
                                placeholder="Username"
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
                    </GradientBorderView>
                    {isUsernameValid === false && (
                        <Text style={styles.validationText}>Username sudah digunakan</Text>
                    )}
                </View>

                {/* Name Field */}
                <View style={styles.inputContainer}>
                    <Text style={styles.label}>Nama Lengkap</Text>
                    <GradientBorderView useGlassBackground={true}>
                        <View style={styles.inputWrapper}>
                            <Ionicons name="person-outline" size={20} color={colors.neutral.gray500} style={styles.inputIcon} />
                            <TextInput
                                style={styles.input}
                                placeholder="Nama Lengkap"
                                value={name}
                                onChangeText={setName}
                            />
                        </View>
                    </GradientBorderView>
                </View>

                {/* DOB Field */}
                <View style={styles.inputContainer}>
                    <DatePicker
                        label="Tanggal Lahir"
                        value={dob as Date}
                        onChange={setDob}
                    />
                </View>

                {/* Gender Field */}
                <View style={styles.inputContainer}>
                    <Text style={styles.label}>Jenis Kelamin</Text>
                    <View style={styles.genderContainer}>
                        {(['Laki-laki', 'Perempuan'] as const).map((item) => (
                            <GradientBorderView
                                key={item}
                                colors={gender === item ? gradients.primary : ['rgba(255,255,255,0.4)', 'rgba(255,255,255,0.4)']}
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

                {/* Payment Methods */}
                <View style={styles.sectionHeader}>
                    <Text style={styles.label}>Metode Pembayaran</Text>
                    <Pressable onPress={addPaymentMethod}>
                        <Text style={styles.addMethodText}>+ Tambah</Text>
                    </Pressable>
                </View>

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
                                <Pressable onPress={() => removePaymentMethod(index)}>
                                    <Ionicons name="trash-outline" size={18} color={colors.error} />
                                </Pressable>
                            </View>

                            <View style={styles.paymentTypeRow}>
                                <Pressable
                                    style={[styles.paymentTypeBtn, method.type === 'bank' && styles.paymentTypeBtnActive]}
                                    onPress={() => updatePaymentMethod(index, { type: 'bank' })}
                                >
                                    <Text style={[styles.paymentTypeText, method.type === 'bank' && styles.paymentTypeTextActive]}>Bank</Text>
                                </Pressable>
                                <Pressable
                                    style={[styles.paymentTypeBtn, method.type === 'ewallet' && styles.paymentTypeBtnActive]}
                                    onPress={() => updatePaymentMethod(index, { type: 'ewallet' })}
                                >
                                    <Text style={[styles.paymentTypeText, method.type === 'ewallet' && styles.paymentTypeTextActive]}>E-Wallet</Text>
                                </Pressable>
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
                                    <View style={[styles.inputWrapper, { backgroundColor: 'rgba(255,255,255,0.4)' }]}>
                                        <TextInput
                                            style={styles.input}
                                            placeholder={method.type === 'bank' ? "Nomor Rekening" : "Nomor HP / Akun"}
                                            value={method.accountNumber}
                                            onChangeText={(text) => updatePaymentMethod(index, { accountNumber: text })}
                                            keyboardType="numeric"
                                        />
                                    </View>
                                </GradientBorderView>
                            </View>
                            <View style={{ marginTop: spacing.sm }}>
                                <GradientBorderView useGlassBackground={true} borderWidth={1.0}>
                                    <View style={[styles.inputWrapper, { backgroundColor: 'rgba(255,255,255,0.4)' }]}>
                                        <TextInput
                                            style={styles.input}
                                            placeholder="Nama Pemilik"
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
                    colors={gradients.primary}
                    style={{ backgroundColor: 'transparent' }}
                    containerStyle={{ marginTop: spacing.md, ...shadows.md }}
                >
                    <Pressable
                        style={styles.button}
                        onPress={handleSave}
                        disabled={loading}
                    >
                        {loading ? (
                            <ActivityIndicator color="#FFFFFF" />
                        ) : (
                            <Text style={styles.buttonText}>Simpan Perubahan</Text>
                        )}
                    </Pressable>
                </GradientBorderView>

                <View style={{ height: 40 }} />
            </ScrollView>
        </View>
    );
}

const styles = StyleSheet.create({
    headerRow: {
        position: 'absolute',
        top: spacing.xl,
        left: spacing.lg,
        zIndex: 10,
    },
    backButton: {
        padding: 8,
        backgroundColor: 'rgba(255,255,255,0.5)',
        borderRadius: 20,
    },
    form: { marginTop: spacing.sm },
    avatarContainer: {
        alignItems: 'center',
        marginBottom: spacing.lg,
    },
    avatarWrapper: {
        position: 'relative',
        width: 100,
        height: 100,
        marginBottom: spacing.xs,
    },
    editIconBadge: {
        position: 'absolute',
        bottom: 0,
        right: 0,
        backgroundColor: colors.primary.purple,
        width: 32,
        height: 32,
        borderRadius: 16,
        alignItems: 'center',
        justifyContent: 'center',
        borderWidth: 2,
        borderColor: colors.neutral.white,
    },
    changePhotoText: {
        fontSize: typography.fontSizes.sm,
        color: colors.primary.purple,
        fontWeight: '600',
    },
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
    validationText: {
        color: colors.error,
        fontSize: typography.fontSizes.sm,
        marginTop: 4,
        marginLeft: 4,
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
        marginBottom: spacing.sm,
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
        marginRight: spacing.xs,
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
    buttonText: {
        fontSize: typography.fontSizes.base,
        fontWeight: typography.fontWeights.bold as any,
        color: colors.neutral.white,
    },
});
