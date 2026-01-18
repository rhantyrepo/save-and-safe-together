import React, { useState } from 'react';
import { View, Text, StyleSheet, Pressable, ScrollView, Modal } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { LinearGradient } from 'expo-linear-gradient';
import { colors, spacing, typography, borderRadius, shadows, gradients } from '../constants/theme';

export const INDONESIAN_PAYMENT_PROVIDERS = [
    // Banks
    { label: 'BCA', value: 'BCA', type: 'bank' },
    { label: 'BRI', value: 'BRI', type: 'bank' },
    { label: 'BNI', value: 'BNI', type: 'bank' },
    { label: 'Mandiri', value: 'Mandiri', type: 'bank' },
    { label: 'CIMB Niaga', value: 'CIMB Niaga', type: 'bank' },
    { label: 'Danamon', value: 'Danamon', type: 'bank' },
    { label: 'Bank Permata', value: 'Bank Permata', type: 'bank' },
    { label: 'BTN', value: 'BTN', type: 'bank' },
    { label: 'Maybank', value: 'Maybank', type: 'bank' },
    { label: 'OCBC NISP', value: 'OCBC NISP', type: 'bank' },
    { label: 'Panin Bank', value: 'Panin Bank', type: 'bank' },
    { label: 'Bank Jago', value: 'Bank Jago', type: 'bank' },
    { label: 'SeaBank', value: 'SeaBank', type: 'bank' },
    { label: 'Bank Neo Commerce', value: 'Bank Neo Commerce', type: 'bank' },

    // E-Wallets
    { label: 'GoPay', value: 'GoPay', type: 'ewallet' },
    { label: 'OVO', value: 'OVO', type: 'ewallet' },
    { label: 'DANA', value: 'DANA', type: 'ewallet' },
    { label: 'ShopeePay', value: 'ShopeePay', type: 'ewallet' },
    { label: 'LinkAja', value: 'LinkAja', type: 'ewallet' },
];

interface PaymentProviderDropdownProps {
    value: string;
    onSelect: (value: string) => void;
    placeholder?: string;
    type?: 'bank' | 'ewallet';
}

export const PaymentProviderDropdown: React.FC<PaymentProviderDropdownProps> = ({
    value,
    onSelect,
    placeholder = 'Pilih Provider',
    type
}) => {
    const [modalVisible, setModalVisible] = useState(false);

    const selectedProvider = INDONESIAN_PAYMENT_PROVIDERS.find(p => p.value === value);

    return (
        <>
            <Pressable
                style={styles.dropdownButton}
                onPress={() => setModalVisible(true)}
            >
                <Text style={[styles.dropdownText, !value && styles.placeholder]}>
                    {selectedProvider?.label || placeholder}
                </Text>
                <Ionicons name="chevron-down" size={20} color={colors.neutral.white} />
            </Pressable>

            <Modal
                visible={modalVisible}
                transparent
                animationType="slide"
                onRequestClose={() => setModalVisible(false)}
            >
                <Pressable style={styles.overlay} onPress={() => setModalVisible(false)}>
                    <View style={styles.modalContainer}>
                        <View style={styles.modalContent}>
                            <LinearGradient
                                colors={gradients.card}
                                start={{ x: 0, y: 0 }}
                                end={{ x: 1, y: 1 }}
                                style={styles.gradientContent}
                            >
                                <View style={styles.modalHeader}>
                                    <Text style={styles.modalTitle}>Pilih Provider Pembayaran</Text>
                                    <Pressable onPress={() => setModalVisible(false)} style={styles.closeButton}>
                                        <Ionicons name="close" size={24} color={colors.neutral.white} />
                                    </Pressable>
                                </View>

                                <ScrollView style={styles.optionsList} showsVerticalScrollIndicator={false}>
                                    {(!type || type === 'bank') && (
                                        <>
                                            <Text style={styles.sectionTitle}>Bank</Text>
                                            {INDONESIAN_PAYMENT_PROVIDERS
                                                .filter(p => p.type === 'bank')
                                                .map((provider) => (
                                                    <Pressable
                                                        key={provider.value}
                                                        style={[
                                                            styles.optionItem,
                                                            value === provider.value && styles.optionItemSelected
                                                        ]}
                                                        onPress={() => {
                                                            onSelect(provider.value);
                                                            setModalVisible(false);
                                                        }}
                                                    >
                                                        <Text style={[
                                                            styles.optionText,
                                                            value === provider.value && styles.optionTextSelected
                                                        ]}>
                                                            {provider.label}
                                                        </Text>
                                                        {value === provider.value && (
                                                            <Ionicons name="checkmark" size={20} color={colors.neutral.white} />
                                                        )}
                                                    </Pressable>
                                                ))}
                                        </>
                                    )}

                                    {(!type || type === 'ewallet') && (
                                        <>
                                            <Text style={[styles.sectionTitle, !type ? { marginTop: spacing.md } : undefined]}>E-Wallet</Text>
                                            {INDONESIAN_PAYMENT_PROVIDERS
                                                .filter(p => p.type === 'ewallet')
                                                .map((provider) => (
                                                    <Pressable
                                                        key={provider.value}
                                                        style={[
                                                            styles.optionItem,
                                                            value === provider.value && styles.optionItemSelected
                                                        ]}
                                                        onPress={() => {
                                                            onSelect(provider.value);
                                                            setModalVisible(false);
                                                        }}
                                                    >
                                                        <Text style={[
                                                            styles.optionText,
                                                            value === provider.value && styles.optionTextSelected
                                                        ]}>
                                                            {provider.label}
                                                        </Text>
                                                        {value === provider.value && (
                                                            <Ionicons name="checkmark" size={20} color={colors.neutral.white} />
                                                        )}
                                                    </Pressable>
                                                ))}
                                        </>
                                    )}
                                </ScrollView>
                            </LinearGradient>
                        </View>
                    </View>
                </Pressable>
            </Modal>
        </>
    );
};

const styles = StyleSheet.create({
    dropdownButton: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        backgroundColor: 'rgba(255,255,255,0.1)',
        borderWidth: 0.3,
        borderColor: 'rgba(255,255,255,0.2)',
        borderRadius: borderRadius.lg,
        padding: spacing.md,
        minHeight: 50,
    },
    dropdownText: {
        fontSize: typography.fontSizes.base,
        color: colors.neutral.white,
    },
    placeholder: {
        color: colors.neutral.white,
    },
    overlay: {
        flex: 1,
        backgroundColor: 'rgba(0, 0, 0, 0.5)',
        justifyContent: 'flex-end',
    },
    gradientContent: {
        flex: 1,
        borderTopLeftRadius: borderRadius.xl,
        borderTopRightRadius: borderRadius.xl,
    },
    modalContent: {
        flex: 1,
    },
    modalContainer: {
        borderTopLeftRadius: borderRadius.xl,
        borderTopRightRadius: borderRadius.xl,
        maxHeight: '80%',
        minHeight: 400,
        overflow: 'hidden',
        ...shadows.xl,
    },
    modalHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        padding: spacing.lg,
        borderBottomWidth: 1,
        borderBottomColor: 'rgba(255,255,255,0.1)',
    },
    modalTitle: {
        fontSize: typography.fontSizes.lg,
        fontWeight: typography.fontWeights.bold as any,
        color: colors.neutral.white,
    },
    closeButton: {
        width: 40,
        height: 40,
        borderRadius: 20,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: 'rgba(255,255,255,0.1)',
    },
    optionsList: {
        padding: spacing.lg,
    },
    sectionTitle: {
        fontSize: typography.fontSizes.sm,
        fontWeight: typography.fontWeights.semibold as any,
        color: 'rgba(255,255,255,0.6)',
        marginBottom: spacing.sm,
        textTransform: 'uppercase',
    },
    optionItem: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        padding: spacing.md,
        borderRadius: borderRadius.md,
        marginBottom: spacing.xs,
        borderWidth: 1,
        borderColor: 'transparent',
    },
    optionItemSelected: {
        backgroundColor: colors.primary.purple,
    },
    optionText: {
        fontSize: typography.fontSizes.base,
        color: colors.neutral.white,
    },
    optionTextSelected: {
        color: colors.neutral.white,
        fontWeight: typography.fontWeights.bold as any,
    },
});
