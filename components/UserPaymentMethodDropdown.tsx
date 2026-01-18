import React, { useState } from 'react';
import { View, Text, StyleSheet, Pressable, ScrollView, Modal } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { PaymentMethod } from '../types';
import { colors, spacing, typography, borderRadius, shadows } from '../constants/theme';

interface UserPaymentMethodDropdownProps {
    paymentMethods: PaymentMethod[];
    selectedMethod: PaymentMethod | null;
    onSelect: (method: PaymentMethod) => void;
    placeholder?: string;
}

export const UserPaymentMethodDropdown: React.FC<UserPaymentMethodDropdownProps> = ({
    paymentMethods,
    selectedMethod,
    onSelect,
    placeholder = 'Pilih Metode Pembayaran'
}) => {
    const [modalVisible, setModalVisible] = useState(false);

    const getIconName = (type: string): keyof typeof Ionicons.glyphMap => {
        return type === 'bank' ? 'business' : 'wallet';
    };

    const getProviderColor = (provider: string): string => {
        const colors: { [key: string]: string } = {
            'GoPay': '#00AA5B',
            'OVO': '#4C3494',
            'DANA': '#118EEA',
            'ShopeePay': '#EE4D2D',
            'LinkAja': '#EC2028',
            'BCA': '#0066AE',
            'BRI': '#003872',
            'BNI': '#F37021',
            'Mandiri': '#003A70',
        };
        return colors[provider] || '#666';
    };

    const maskAccountNumber = (accountNumber: string): string => {
        if (accountNumber.length <= 4) return accountNumber;
        const visibleDigits = 4;
        const masked = '*'.repeat(Math.max(0, accountNumber.length - visibleDigits));
        return masked + accountNumber.slice(-visibleDigits);
    };

    return (
        <>
            <Pressable
                style={styles.dropdownButton}
                onPress={() => setModalVisible(true)}
            >
                {selectedMethod ? (
                    <View style={styles.selectedContent}>
                        <View style={[styles.methodIcon, { backgroundColor: getProviderColor(selectedMethod.provider) }]}>
                            <Ionicons name={getIconName(selectedMethod.type)} size={16} color="#FFFFFF" />
                        </View>
                        <View style={styles.selectedInfo}>
                            <Text style={styles.selectedProvider}>{selectedMethod.provider}</Text>
                            <Text style={styles.selectedAccount}>{maskAccountNumber(selectedMethod.accountNumber)}</Text>
                        </View>
                    </View>
                ) : (
                    <Text style={styles.placeholder}>{placeholder}</Text>
                )}
                <Ionicons name="chevron-down" size={20} color={colors.neutral.gray500} />
            </Pressable>

            <Modal
                visible={modalVisible}
                transparent
                animationType="slide"
                onRequestClose={() => setModalVisible(false)}
            >
                <Pressable style={styles.overlay} onPress={() => setModalVisible(false)}>
                    <View style={styles.modalContainer}>
                        <View style={styles.modalHeader}>
                            <Text style={styles.modalTitle}>Pilih Metode Pembayaran</Text>
                            <Pressable onPress={() => setModalVisible(false)} style={styles.closeButton}>
                                <Ionicons name="close" size={24} color={colors.neutral.gray700} />
                            </Pressable>
                        </View>

                        <ScrollView style={styles.methodsList} showsVerticalScrollIndicator={false}>
                            {paymentMethods.length === 0 ? (
                                <View style={styles.emptyState}>
                                    <Ionicons name="card-outline" size={48} color={colors.neutral.gray400} />
                                    <Text style={styles.emptyText}>Belum ada metode pembayaran</Text>
                                    <Text style={styles.emptySubtext}>Tambahkan di halaman Profil</Text>
                                </View>
                            ) : (
                                paymentMethods.map((method, index) => (
                                    <Pressable
                                        key={index}
                                        style={[
                                            styles.methodItem,
                                            selectedMethod?.accountNumber === method.accountNumber &&
                                            selectedMethod?.provider === method.provider &&
                                            styles.methodItemSelected
                                        ]}
                                        onPress={() => {
                                            onSelect(method);
                                            setModalVisible(false);
                                        }}
                                    >
                                        <View style={[styles.methodIcon, { backgroundColor: getProviderColor(method.provider) }]}>
                                            <Ionicons name={getIconName(method.type)} size={20} color="#FFFFFF" />
                                        </View>
                                        <View style={styles.methodInfo}>
                                            <Text style={styles.methodProvider}>{method.provider}</Text>
                                            <Text style={styles.methodAccount}>
                                                {maskAccountNumber(method.accountNumber)}
                                            </Text>
                                            <Text style={styles.methodName}>a.n. {method.accountName}</Text>
                                        </View>
                                        {selectedMethod?.accountNumber === method.accountNumber &&
                                            selectedMethod?.provider === method.provider && (
                                                <Ionicons name="checkmark-circle" size={24} color={colors.primary.purple} />
                                            )}
                                    </Pressable>
                                ))
                            )}
                        </ScrollView>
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
        backgroundColor: colors.neutral.white,
        borderWidth: 1,
        borderColor: colors.neutral.gray300,
        borderRadius: borderRadius.lg,
        padding: spacing.md,
        minHeight: 56,
    },
    selectedContent: {
        flexDirection: 'row',
        alignItems: 'center',
        flex: 1,
    },
    selectedInfo: {
        flex: 1,
    },
    selectedProvider: {
        fontSize: typography.fontSizes.base,
        fontWeight: typography.fontWeights.semibold as any,
        color: colors.neutral.gray900,
    },
    selectedAccount: {
        fontSize: typography.fontSizes.sm,
        color: colors.neutral.gray600,
        marginTop: 2,
    },
    placeholder: {
        fontSize: typography.fontSizes.base,
        color: colors.neutral.gray400,
    },
    overlay: {
        flex: 1,
        backgroundColor: 'rgba(0, 0, 0, 0.5)',
        justifyContent: 'flex-end',
    },
    modalContainer: {
        backgroundColor: colors.neutral.white,
        borderTopLeftRadius: borderRadius.xl,
        borderTopRightRadius: borderRadius.xl,
        maxHeight: '70%',
        ...shadows.lg,
    },
    modalHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        padding: spacing.lg,
        borderBottomWidth: 1,
        borderBottomColor: colors.neutral.gray200,
    },
    modalTitle: {
        fontSize: typography.fontSizes.lg,
        fontWeight: typography.fontWeights.bold as any,
        color: colors.neutral.gray900,
    },
    closeButton: {
        width: 40,
        height: 40,
        borderRadius: 20,
        alignItems: 'center',
        justifyContent: 'center',
    },
    methodsList: {
        padding: spacing.lg,
    },
    emptyState: {
        alignItems: 'center',
        paddingVertical: spacing.xl,
    },
    emptyText: {
        fontSize: typography.fontSizes.base,
        fontWeight: typography.fontWeights.semibold as any,
        color: colors.neutral.gray700,
        marginTop: spacing.md,
    },
    emptySubtext: {
        fontSize: typography.fontSizes.sm,
        color: colors.neutral.gray500,
        marginTop: spacing.xs,
    },
    methodItem: {
        flexDirection: 'row',
        alignItems: 'center',
        padding: spacing.md,
        borderRadius: borderRadius.lg,
        marginBottom: spacing.sm,
        borderWidth: 1,
        borderColor: colors.neutral.gray200,
        backgroundColor: colors.neutral.white,
    },
    methodItemSelected: {
        borderColor: colors.primary.purple,
        backgroundColor: colors.primary.pinkLight,
    },
    methodIcon: {
        width: 40,
        height: 40,
        borderRadius: 20,
        alignItems: 'center',
        justifyContent: 'center',
        marginRight: spacing.md,
    },
    methodInfo: {
        flex: 1,
    },
    methodProvider: {
        fontSize: typography.fontSizes.base,
        fontWeight: typography.fontWeights.semibold as any,
        color: colors.neutral.gray900,
    },
    methodAccount: {
        fontSize: typography.fontSizes.sm,
        color: colors.neutral.gray600,
        marginTop: 2,
    },
    methodName: {
        fontSize: typography.fontSizes.xs,
        color: colors.neutral.gray500,
        marginTop: 2,
    },
});
