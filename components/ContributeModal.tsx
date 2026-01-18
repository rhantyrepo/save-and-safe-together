import React from 'react';
import { View, Text, StyleSheet, Modal, Pressable, ScrollView, Platform, Linking } from 'react-native';
import { colors, spacing, typography, borderRadius, shadows } from '../constants/theme';
import Ionicons from '@expo/vector-icons/Ionicons';
import { Group } from '../types';
import { BlurView } from 'expo-blur';
import { LinearGradient } from 'expo-linear-gradient';

interface ContributeModalProps {
    visible: boolean;
    onClose: () => void;
    group: Group;
    onProceed: () => void; // Proceed to SubmitProofModal
}

export const ContributeModal = ({ visible, onClose, group, onProceed }: ContributeModalProps) => {
    const handleOpenApp = (app: string) => {
        // In a real app, we would use deep links here
        // For now, we'll just show an alert or log it
        console.log(`Open ${app} app`);
    };

    if (!visible) return null;

    return (
        <Modal
            visible={visible}
            transparent
            animationType="slide"
            onRequestClose={onClose}
        >
            <View style={styles.overlay}>
                <Pressable style={styles.backdrop} onPress={onClose} />

                <LinearGradient
                    colors={['rgba(255, 182, 217, 0.98)', 'rgba(192, 132, 252, 0.95)', 'rgba(255, 182, 217, 0.98)']}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 1 }}
                    style={styles.contentContainer}
                >
                    <View style={styles.content}>
                        {/* Drag Handle */}
                        <View style={styles.dragHandle} />

                        <View style={styles.header}>
                            <Text style={styles.title}>Nabung Sekarang</Text>
                            <Pressable onPress={onClose} style={styles.closeButton}>
                                <Ionicons name="close" size={24} color={colors.neutral.white} />
                            </Pressable>
                        </View>

                        <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>
                            <View style={styles.groupInfoContainer}>
                                <Text style={styles.label}>Grup</Text>
                                <Text style={styles.groupTitle}>{group.title}</Text>
                                {group.caption && <Text style={styles.groupCaption}>{group.caption}</Text>}
                            </View>

                            <View style={styles.divider} />

                            <View style={styles.destinationContainer}>
                                <Text style={styles.label}>Tujuan Transfer (Admin)</Text>
                                <View style={styles.accountCard}>
                                    <View style={styles.accountHeader}>
                                        <View style={styles.providerBadge}>
                                            <Ionicons name="business" size={16} color={colors.neutral.white} />
                                            <Text style={styles.providerText}>{group.adminPaymentMethod?.provider}</Text>
                                        </View>
                                    </View>

                                    <View style={styles.accountDetails}>
                                        <View>
                                            <Text style={styles.accountNumber}>
                                                {group.adminPaymentMethod?.accountNumber}
                                            </Text>
                                            <Text style={styles.accountName}>
                                                a.n. {group.adminPaymentMethod?.accountName}
                                            </Text>
                                        </View>
                                        <Pressable style={styles.copyButton}>
                                            <Ionicons name="copy-outline" size={20} color={colors.neutral.white} />
                                        </Pressable>
                                    </View>
                                </View>
                            </View>

                            <View style={styles.appsSection}>
                                <Text style={styles.label}>Buka Aplikasi Pembayaran</Text>
                                <View style={styles.appsRow}>
                                    {[
                                        { name: 'GoPay', icon: 'wallet-outline', color: '#00AED1' },
                                        { name: 'OVO', icon: 'wallet-outline', color: '#4C2A86' },
                                        { name: 'Dana', icon: 'wallet-outline', color: '#118EEA' },
                                        { name: 'BCA', icon: 'business-outline', color: '#0060AF' }
                                    ].map((app) => (
                                        <Pressable
                                            key={app.name}
                                            style={styles.appItem}
                                            onPress={() => handleOpenApp(app.name)}
                                        >
                                            <View style={[styles.appIconContainer, { backgroundColor: 'rgba(255,255,255,0.2)' }]}>
                                                <Ionicons name={app.icon as any} size={24} color={colors.neutral.white} />
                                            </View>
                                            <Text style={styles.appName}>{app.name}</Text>
                                        </Pressable>
                                    ))}
                                </View>
                            </View>

                            <View style={styles.tipCard}>
                                <Ionicons name="information-circle" size={20} color={colors.neutral.white} />
                                <Text style={styles.tipText}>
                                    Silakan lakukan transfer secara manual melalui aplikasi perbankan atau e-wallet Anda.
                                </Text>
                            </View>
                        </ScrollView>

                        <View style={styles.footer}>
                            <Pressable style={styles.primaryButton} onPress={onProceed}>
                                <Text style={styles.primaryButtonText}>Saya Sudah Transfer</Text>
                                <Ionicons name="arrow-forward" size={20} color={colors.primary.purple} />
                            </Pressable>
                            <Text style={styles.footerNote}>
                                Selesaikan transfer sebelum lanjut mengunggah bukti.
                            </Text>
                        </View>
                    </View>
                </LinearGradient>
            </View>
        </Modal>
    );
};

const styles = StyleSheet.create({
    overlay: {
        flex: 1,
        justifyContent: 'flex-end',
    },
    backdrop: {
        ...StyleSheet.absoluteFillObject,
        backgroundColor: 'rgba(0,0,0,0.4)',
    },
    contentContainer: {
        borderTopLeftRadius: 32,
        borderTopRightRadius: 32,
        overflow: 'hidden',
    },
    content: {
        paddingTop: spacing.xs,
        paddingBottom: Platform.OS === 'ios' ? 40 : 20,
    },
    dragHandle: {
        width: 40,
        height: 5,
        backgroundColor: 'rgba(255,255,255,0.3)',
        borderRadius: 2.5,
        alignSelf: 'center',
        marginTop: spacing.sm,
        marginBottom: spacing.md,
    },
    header: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingHorizontal: spacing.xl,
        marginBottom: spacing.lg,
    },
    title: {
        fontSize: typography.fontSizes.xl,
        fontWeight: typography.fontWeights.bold as any,
        color: colors.neutral.white,
    },
    closeButton: {
        padding: spacing.xs,
        backgroundColor: 'rgba(255,255,255,0.1)',
        borderRadius: borderRadius.full,
    },
    scrollContent: {
        paddingHorizontal: spacing.xl,
    },
    groupInfoContainer: {
        marginBottom: spacing.md,
    },
    label: {
        fontSize: typography.fontSizes.xs,
        color: 'rgba(255,255,255,0.7)',
        textTransform: 'uppercase',
        letterSpacing: 1,
        marginBottom: spacing.xs,
        fontWeight: typography.fontWeights.semibold as any,
    },
    groupTitle: {
        fontSize: typography.fontSizes.lg,
        fontWeight: typography.fontWeights.bold as any,
        color: colors.neutral.white,
    },
    groupCaption: {
        fontSize: typography.fontSizes.sm,
        color: 'rgba(255,255,255,0.8)',
        marginTop: 4,
    },
    divider: {
        height: 1,
        backgroundColor: 'rgba(255,255,255,0.2)',
        marginVertical: spacing.lg,
    },
    destinationContainer: {
        marginBottom: spacing.xl,
    },
    accountCard: {
        backgroundColor: 'rgba(255,255,255,0.1)',
        borderRadius: borderRadius.xl,
        padding: spacing.lg,
        borderWidth: 1,
        borderColor: 'rgba(255,255,255,0.2)',
    },
    accountHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: spacing.md,
    },
    providerBadge: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: spacing.xs,
        backgroundColor: 'rgba(255,255,255,0.2)',
        paddingHorizontal: spacing.sm,
        paddingVertical: 4,
        borderRadius: borderRadius.md,
    },
    providerText: {
        fontSize: typography.fontSizes.sm,
        fontWeight: typography.fontWeights.bold as any,
        color: colors.neutral.white,
    },
    accountDetails: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
    },
    accountNumber: {
        fontSize: typography.fontSizes['2xl'],
        fontWeight: typography.fontWeights.bold as any,
        color: colors.neutral.white,
        letterSpacing: 1,
    },
    accountName: {
        fontSize: typography.fontSizes.sm,
        color: 'rgba(255,255,255,0.8)',
        marginTop: 2,
    },
    copyButton: {
        padding: spacing.sm,
        backgroundColor: 'rgba(255,255,255,0.2)',
        borderRadius: borderRadius.lg,
    },
    appsSection: {
        marginBottom: spacing.xl,
    },
    appsRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        marginTop: spacing.sm,
    },
    appItem: {
        alignItems: 'center',
        gap: spacing.xs,
    },
    appIconContainer: {
        width: 56,
        height: 56,
        borderRadius: borderRadius.lg,
        alignItems: 'center',
        justifyContent: 'center',
    },
    appName: {
        fontSize: typography.fontSizes.xs,
        color: colors.neutral.white,
        fontWeight: typography.fontWeights.medium as any,
    },
    tipCard: {
        flexDirection: 'row',
        backgroundColor: 'rgba(255,255,255,0.1)',
        padding: spacing.md,
        borderRadius: borderRadius.lg,
        gap: spacing.sm,
        alignItems: 'center',
    },
    tipText: {
        flex: 1,
        fontSize: typography.fontSizes.xs,
        color: colors.neutral.white,
        lineHeight: 18,
    },
    footer: {
        paddingHorizontal: spacing.xl,
        marginTop: spacing.xl,
    },
    primaryButton: {
        backgroundColor: colors.neutral.white,
        height: 56,
        borderRadius: borderRadius.xl,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: spacing.sm,
        ...shadows.md,
    },
    primaryButtonText: {
        color: colors.primary.purple,
        fontSize: typography.fontSizes.base,
        fontWeight: typography.fontWeights.bold as any,
    },
    footerNote: {
        fontSize: 10,
        color: 'rgba(255,255,255,0.6)',
        textAlign: 'center',
        marginTop: spacing.sm,
    },
});
