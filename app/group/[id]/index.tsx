import React, { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import {
    View,
    Text,
    StyleSheet,
    ScrollView,
    Pressable,
    Image,
    ActivityIndicator,
    Share,
    Modal,
    TextInput,
    KeyboardAvoidingView,
    Platform,
    RefreshControl,
    Dimensions
} from 'react-native';
import { BlurView } from 'expo-blur';
import { useLocalSearchParams, useRouter } from 'expo-router';
import Ionicons from '@expo/vector-icons/Ionicons';
import { LinearGradient } from 'expo-linear-gradient';
import { Header } from '../../../components/Header';
import { NabungSekarangModal } from '../../../components/NabungSekarangModal';
import { SubmitProofModal } from '../../../components/SubmitProofModal';
import { AdminVerifyModal } from '../../../components/AdminVerifyModal';
import { CairkanTabunganModal } from '../../../components/CairkanTabunganModal';
import { AdminUploadWithdrawalProofModal } from '../../../components/AdminUploadWithdrawalProofModal';
import { MemberConfirmReceiveModal } from '../../../components/MemberConfirmReceiveModal';
import { ShareModal } from '../../../components/ShareModal';
import { FriendSelectionModal } from '../../../components/FriendSelectionModal';
import { CustomAlertModal } from '../../../components/CustomAlertModal';
import { ConfirmDialog } from '../../../components/ConfirmDialog';
import { Avatar } from '../../../components/Avatar';
import { colors, spacing, typography, borderRadius, shadows, gradients } from '../../../constants/theme';
import { formatCurrency } from '../../../utils/currency';
import { useApp } from '../../../context/AppContext';
import { groupService } from '../../../services/groupService';
import { contributionService } from '../../../services/contributionService';
import { profileService } from '../../../services/profileService';
import { supabase } from '../../../lib/supabase';

const { width: SCREEN_WIDTH } = Dimensions.get('window');

export default function GroupDetailPage() {
    const { id, action } = useLocalSearchParams();
    const router = useRouter();
    const { user } = useApp();

    const [group, setGroup] = useState<any>(null);
    const [members, setMembers] = useState<any[]>([]);
    const [contributions, setContributions] = useState<any[]>([]);
    const [media, setMedia] = useState<any[]>([]);
    const [paymentMethods, setPaymentMethods] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);
    const [contributeModalVisible, setContributeModalVisible] = useState(false);
    const [submitProofVisible, setSubmitProofVisible] = useState(false);
    const [adminVerifyVisible, setAdminVerifyVisible] = useState(false);
    const [withdrawModalVisible, setWithdrawModalVisible] = useState(false);
    const [adminUploadProofVisible, setAdminUploadProofVisible] = useState(false);
    const [confirmReceiveVisible, setConfirmReceiveVisible] = useState(false);
    const [selectedContribution, setSelectedContribution] = useState<any>(null);
    const [selectedWithdrawal, setSelectedWithdrawal] = useState<any>(null);
    const [shareModalVisible, setShareModalVisible] = useState(false);
    const [inviteModalVisible, setInviteModalVisible] = useState(false);
    const [currentSlide, setCurrentSlide] = useState(0);
    const [activeTab, setActiveTab] = useState<'members' | 'history' | 'verification'>('members');
    const [verifiedTotal, setVerifiedTotal] = useState(0);
    const [userWithdrawal, setUserWithdrawal] = useState<any>(null);
    const [groupWithdrawals, setGroupWithdrawals] = useState<any[]>([]);

    // Unified History States
    const [historyFilter, setHistoryFilter] = useState<'all' | 'simpanan' | 'pencairan' | 'anggota'>('all');
    const [historySort, setHistorySort] = useState<'desc' | 'asc'>('desc');
    const [showHistoryFilterDropdown, setShowHistoryFilterDropdown] = useState(false);

    const [verificationFilter, setVerificationFilter] = useState<'all' | 'pending' | 'confirmed'>('all');
    const [showFilterDropdown, setShowFilterDropdown] = useState(false);
    const scrollViewRef = useRef<ScrollView>(null);
    const [alertConfig, setAlertConfig] = useState<{ visible: boolean; title: string; message: string; type: 'default' | 'destructive' | 'success' }>({
        visible: false,
        title: '',
        message: '',
        type: 'default'
    });
    const [deleteConfirmVisible, setDeleteConfirmVisible] = useState(false);

    const showAlert = (title: string, message: string, type: 'default' | 'destructive' | 'success' = 'default') => {
        setAlertConfig({ visible: true, title, message, type });
    };

    const hideAlert = () => {
        setAlertConfig(prev => ({ ...prev, visible: false }));
    };

    // Derived State & Hooks
    const isAdmin = useMemo(() => group ? group.admin_id === user?.id : false, [group, user]);
    const isMember = useMemo(() => members.some(m => m.user_id === user?.id && m.status === 'approved'), [members, user]);
    const hasRequested = useMemo(() => members.some(m => m.user_id === user?.id && m.status === 'pending'), [members, user]);
    const isCompleted = useMemo(() => group ? group.status === 'completed' : false, [group]);
    const progress = useMemo(() => group ? (Number(group.current_amount) / Number(group.target_amount)) * 100 : 0, [group]);
    const targetReached = useMemo(() => group ? (group.current_amount || 0) >= group.target_amount : false, [group]);

    const deadlineInfo = useMemo(() => {
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        if (!group?.deadline) return { today, deadlineDate: today, deadlinePassed: false };
        const dDate = new Date(group.deadline);
        dDate.setHours(0, 0, 0, 0);
        return { today, deadlineDate: dDate, deadlinePassed: today > dDate };
    }, [group]);

    const { today, deadlineDate, deadlinePassed } = deadlineInfo;

    const mediaSlides = useMemo(() => {
        const slides = [];
        slides.push({ type: 'progress' });
        if (media && media.length > 0) {
            slides.push(...media.map((item: any) => ({ type: item.media_type, url: item.media_url })));
        }
        return slides;
    }, [media]);

    useEffect(() => {
        if (id && user) {
            loadGroupData();
        }
    }, [id, user]);

    // Real-time listener for group updates
    useEffect(() => {
        if (!id) return;

        const channel = supabase
            .channel(`group-updates-${id}`)
            .on(
                'postgres_changes',
                {
                    event: '*',
                    schema: 'public',
                    table: 'groups',
                    filter: `id=eq.${id}`
                },
                () => loadGroupData()
            )
            .on(
                'postgres_changes',
                {
                    event: '*',
                    schema: 'public',
                    table: 'contributions',
                    filter: `group_id=eq.${id}`
                },
                () => loadGroupData()
            )
            .on(
                'postgres_changes',
                {
                    event: '*',
                    schema: 'public',
                    table: 'withdrawals',
                    filter: `group_id=eq.${id}`
                },
                () => loadGroupData()
            )
            .on(
                'postgres_changes',
                {
                    event: '*',
                    schema: 'public',
                    table: 'group_members',
                    filter: `group_id=eq.${id}`
                },
                () => loadGroupData()
            )
            .subscribe();

        return () => {
            supabase.removeChannel(channel);
        };
    }, [id]);

    // Auto-trigger action
    useEffect(() => {
        if (action === 'contribute' && !loading) {
            const timer = setTimeout(() => setContributeModalVisible(true), 300);
            return () => clearTimeout(timer);
        }
    }, [action, loading]);

    const loadGroupData = async () => {
        if (!id || !user) return;

        setLoading(true);
        try {
            // Try to get full group data (works for members)
            let groupData = await groupService.getGroup(id as string);

            // If null (user not a member), try public fetch
            if (!groupData) {
                groupData = await groupService.getGroupPublic(id as string);
            }

            // Only fetch member-specific data if we got group data
            if (groupData) {
                const [membersData, contributionsData, mediaData, paymentMethodsData, verifiedTotalValue, withdrawalData, allWithdrawalsData] = await Promise.all([
                    groupService.getGroupMembers(id as string),
                    contributionService.getGroupContributions(id as string),
                    groupService.getGroupMedia(id as string),
                    profileService.getPaymentMethods(user.id),
                    groupService.getVerifiedTotal(id as string),
                    contributionService.getUserGroupWithdrawal(id as string, user.id),
                    contributionService.getGroupWithdrawals(id as string)
                ]);

                setGroup(groupData);
                setMembers(membersData || []);
                setContributions(contributionsData || []);
                setMedia(mediaData || []);
                setPaymentMethods(paymentMethodsData || []);
                setVerifiedTotal(verifiedTotalValue || 0);
                setUserWithdrawal(withdrawalData);
                setGroupWithdrawals(allWithdrawalsData || []);
            } else {
                setGroup(null);
            }
        } catch (error) {
            console.error('Error loading group:', error);
            showAlert('Error', 'Gagal memuat data grup', 'destructive');
        } finally {
            setLoading(false);
        }
    };

    // Aggregate Pending Actions (Verifikasi Tab)
    const pendingActions = useMemo(() => {
        const pendingContributions = contributions
            .filter(c => c.status === 'pending')
            .map(c => ({ ...c, type: 'contribution' as const }));

        const pendingWithdrawals = groupWithdrawals
            .filter(w => w.status === 'pending')
            .map(w => ({ ...w, type: 'withdrawal' as const }));

        // Include join requests for admins
        const pendingJoins = isAdmin ? members
            .filter(m => m.status === 'pending')
            .map(m => ({
                ...m,
                type: 'join_request' as const,
                created_at: m.joined_at || m.created_at || new Date().toISOString()
            })) : [];

        return [...pendingContributions, ...pendingWithdrawals, ...pendingJoins].sort((a, b) =>
            new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
        );
    }, [contributions, groupWithdrawals, members, isAdmin]);

    // Aggregate Unified History Feed (Riwayat Tab)
    const historyFeed = useMemo(() => {
        const events: any[] = [];

        // 1. Contributions (Savings)
        contributions
            .filter(c => c.status === 'approved')
            .forEach(c => events.push({
                id: `cont-${c.id}`,
                type: 'simpanan',
                title: 'Tabungan Terverifikasi',
                actor: c.profiles?.full_name || 'Anggota',
                amount: c.amount,
                date: c.created_at,
                originalData: c
            }));

        // 2. Withdrawals (Transfers)
        groupWithdrawals
            .filter(w => w.status === 'completed')
            .forEach(w => events.push({
                id: `with-${w.id}`,
                type: 'pencairan',
                title: 'Dana Terkirim',
                actor: w.recipient?.full_name || 'Admin',
                amount: w.amount,
                date: w.completed_at || w.updated_at,
                originalData: w
            }));

        // 3. Member Joins
        members.forEach(m => events.push({
            id: `join-${m.user_id}-${m.joined_at}`,
            type: 'anggota',
            title: 'Anggota Bergabung',
            actor: m.profiles?.full_name || 'Anggota',
            date: m.joined_at,
            originalData: m
        }));

        // 4. Group Creation (from group metadata)
        if (group) {
            events.push({
                id: `group-create-${group.id}`,
                type: 'anggota',
                title: 'Grup Dibuat',
                actor: 'Admin',
                date: group.created_at,
                originalData: group
            });
        }

        // Apply filtering
        let filtered = historyFilter === 'all'
            ? events
            : events.filter(e => e.type === historyFilter);

        // Apply sorting
        return filtered.sort((a, b) => {
            const timeA = new Date(a.date).getTime();
            const timeB = new Date(b.date).getTime();
            return historySort === 'desc' ? timeB - timeA : timeA - timeB;
        });
    }, [contributions, groupWithdrawals, members, group, historyFilter, historySort]);

    const uploadFile = async (uri: string, path: string) => {
        try {
            const response = await fetch(uri);
            const arrayBuffer = await response.arrayBuffer();
            // Prefix with user ID to match RLS policy: auth.uid() = foldername[1]
            const fileName = `${user?.id || 'anon'}/${path}_${Date.now()}.jpg`;

            const { data, error: uploadError } = await supabase.storage
                .from('transfer_proofs')
                .upload(fileName, arrayBuffer, {
                    contentType: 'image/jpeg',
                    upsert: false
                });

            if (uploadError) throw uploadError;

            // Generate signed URL valid for 10 years (approx)
            const { data: signedData, error: signedError } = await supabase.storage
                .from('transfer_proofs')
                .createSignedUrl(fileName, 315360000);

            if (signedError) throw signedError;

            return signedData.signedUrl;
        } catch (error) {
            console.error('Error uploading file:', error);
            throw error;
        }
    };

    const handleContribute = async (amount: number, proofImage: string, paymentMethodId?: string) => {
        if (!user || !group) return;

        setLoading(true);
        try {
            // 1. Upload proof image
            const publicUrl = await uploadFile(proofImage, `contribution_${user.id}`);

            // 2. Create contribution
            const result = await contributionService.createContribution({
                group_id: group.id,
                user_id: user.id,
                amount,
                proof_url: publicUrl,
                payment_method_id: paymentMethodId,
                status: 'pending',
            });

            if (result) {
                // Auto-verify if admin
                if (isAdmin) {
                    await contributionService.approveContribution(result.id, user.id);
                    showAlert('Sukses', 'Kontribusi berhasil disimpan dan diverifikasi otomatis!', 'success');
                } else {
                    showAlert('Sukses', 'Kontribusi berhasil dikirim! Menunggu persetujuan admin.', 'success');
                }

                setSubmitProofVisible(false);
                loadGroupData();
            }
        } catch (error) {
            console.error('Error creating contribution:', error);
            showAlert('Error', 'Gagal mengirim kontribusi', 'destructive');
        } finally {
            setLoading(false);
        }
    };

    const handleInviteFriends = async (friendIds: string[]) => {
        setLoading(true);
        try {
            const results = await Promise.allSettled(
                friendIds.map(fid => groupService.requestJoinGroup(group.id, fid, 'invited'))
            );

            const successes = results.filter(r => r.status === 'fulfilled' && r.value === true).length;
            const failures = results.length - successes;

            if (failures > 0) {
                showAlert('Info', `${successes} undangan terkirim. ${failures} orang sudah menjadi anggota/pending.`, 'default');
            } else {
                showAlert('Sukses', `${successes} undangan berhasil dikirim!`, 'success');
            }
            // Refresh member list to show invited users for admin
            loadGroupData();
        } catch (error) {
            console.error('Error inviting friends:', error);
            showAlert('Error', 'Gagal mengirim undangan', 'destructive');
        } finally {
            setLoading(false);
            setInviteModalVisible(false);
        }
    };

    const handleVerifyContribution = (contribution: any) => {
        if (isAdmin && contribution.status === 'pending') {
            setSelectedContribution(contribution);
            setAdminVerifyVisible(true);
        }
    };

    const handleApproveContribution = async (id: string) => {
        if (!user) return;
        try {
            await contributionService.approveContribution(id, user.id);
            showAlert('Sukses', 'Kontribusi telah disetujui', 'success');
            setAdminVerifyVisible(false);
            loadGroupData();
        } catch (error) {
            showAlert('Error', 'Gagal menyetujui kontribusi', 'destructive');
        }
    };

    const handleRejectContribution = async (id: string) => {
        try {
            await contributionService.rejectContribution(id, 'Bukti transfer tidak valid atau tidak terbaca');
            showAlert('Selesai', 'Kontribusi telah ditolak', 'success');
            setAdminVerifyVisible(false);
            loadGroupData();
        } catch (error) {
            showAlert('Error', 'Gagal menolak kontribusi', 'destructive');
        }
    };


    const getMemberSavingAmount = (userId: string) => {
        return contributions
            .filter(c => c.user_id === userId && c.status === 'approved')
            .reduce((sum, c) => sum + Number(c.amount), 0);
    };

    const handleRespondToGroupRequest = async (memberId: string, action: 'approved' | 'rejected') => {
        setLoading(true);
        try {
            const success = await groupService.respondToGroupRequest(memberId, action);
            if (success) {
                showAlert('Berhasil', action === 'approved' ? 'Permintaan diterima' : 'Permintaan ditolak', 'success');
                loadGroupData();
            } else {
                showAlert('Gagal', 'Gagal memproses permintaan', 'destructive');
            }
        } catch (error) {
            console.error('Error responding to group request:', error);
            showAlert('Error', 'Terjadi kesalahan saat memproses permintaan', 'destructive');
        } finally {
            setLoading(false);
        }
    };

    const handleDeleteGroup = () => {
        setDeleteConfirmVisible(true);
    };

    const confirmDeleteGroup = async () => {
        setDeleteConfirmVisible(false);
        setLoading(true);
        try {
            const success = await groupService.deleteGroup(id as string);
            if (success) {
                router.replace('/(tabs)/dashboard');
            } else {
                showAlert('Error', 'Gagal menghapus grup', 'destructive');
            }
        } catch (error) {
            console.error('Error deleting group:', error);
            showAlert('Error', 'Terjadi kesalahan saat menghapus grup', 'destructive');
        } finally {
            setLoading(false);
        }
    };

    const handleJoinGroup = async () => {
        if (!id || !user) return;
        setLoading(true);
        try {
            const success = await groupService.requestJoinGroup(id as string, user.id);
            if (success) {
                showAlert('Berhasil', 'Permintaan bergabung telah dikirim. Menunggu persetujuan admin.', 'success');
                loadGroupData();
            } else {
                showAlert('Gagal', 'Gagal mengirim permintaan bergabung', 'destructive');
            }
        } catch (error) {
            console.error('Error joining group:', error);
            showAlert('Error', 'Terjadi kesalahan saat mencoba bergabung', 'destructive');
        } finally {
            setLoading(false);
        }
    };


    if (loading) {
        return (
            <View style={styles.loadingContainer}>
                <ActivityIndicator size="large" color={colors.primary.purple} />
            </View>
        );
    }

    if (!group) {
        return (
            <View style={styles.errorContainer}>
                <Text style={styles.errorText}>Grup tidak ditemukan</Text>
                <Pressable style={styles.backButton} onPress={() => router.back()}>
                    <Text style={styles.backButtonText}>Kembali</Text>
                </Pressable>
            </View>
        );
    }


    return (
        <View style={styles.container}>
            <LinearGradient
                colors={['#E9D5FF', '#FBCFE8']} // Purple 200 to Pink 200 for more vibrancy
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={StyleSheet.absoluteFill}
            />
            <Header
                title={group.title}
                showBack={true}
                rightActions={[
                    {
                        icon: 'notifications-outline',
                        onPress: () => router.push('/notifications'),
                    },
                ]}
            />

            <ScrollView style={styles.scrollView} contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
                {/* Media Carousel Area (Full Width Alignment) */}
                <View style={styles.carouselContainer}>
                    <ScrollView
                        ref={scrollViewRef}
                        horizontal
                        pagingEnabled
                        showsHorizontalScrollIndicator={false}
                        onMomentumScrollEnd={(e) => {
                            const slideIndex = Math.round(e.nativeEvent.contentOffset.x / SCREEN_WIDTH);
                            setCurrentSlide(slideIndex);
                        }}
                    >
                        {mediaSlides.map((slide, index) => {
                            if (slide.type === 'progress') {
                                return (
                                    <View key="progress" style={styles.carouselSlide}>
                                        <View style={styles.progressCard}>
                                            <BlurView intensity={60} tint="light" style={styles.glassBlur} />
                                            <Text style={styles.progressLabel}>Terkumpul</Text>
                                            <Text style={styles.progressAmount}>{formatCurrency(Number(group.current_amount))}</Text>
                                            <Text style={styles.progressTarget}>dari {formatCurrency(Number(group.target_amount))}</Text>

                                            <View style={styles.progressBarContainer}>
                                                <View style={styles.progressBar}>
                                                    <LinearGradient
                                                        colors={[colors.primary.purple, colors.primary.pink]}
                                                        start={{ x: 0, y: 0 }}
                                                        end={{ x: 1, y: 0 }}
                                                        style={[styles.progressFill, { width: `${Math.min(progress, 100)}%` }]}
                                                    />
                                                </View>
                                                <Text style={styles.progressPercentage}>{progress.toFixed(1)}%</Text>
                                            </View>
                                        </View>
                                    </View>
                                );
                            } else {
                                return (
                                    <View key={`media-${index}`} style={styles.carouselSlide}>
                                        <Image
                                            source={{ uri: (slide as any).url }}
                                            style={styles.mediaImage}
                                            resizeMode="cover"
                                        />
                                    </View>
                                );
                            }
                        })}
                    </ScrollView>

                    {/* Carousel Indicators */}
                    {
                        mediaSlides.length > 1 && (
                            <View style={styles.indicators}>
                                {mediaSlides.map((_, index) => (
                                    <View
                                        key={index}
                                        style={[
                                            styles.indicator,
                                            index === currentSlide && styles.indicatorActive
                                        ]}
                                    />
                                ))}
                            </View>
                        )
                    }
                </View >

                {/* Group Details Info Card (Caption, Type, Member Count, Deadline) */}
                < View style={styles.infoCard} >
                    <BlurView intensity={60} tint="light" style={styles.glassBlur} />
                    <View style={styles.infoRow}>
                        <View style={styles.infoItem}>
                            <Ionicons name="people" size={20} color={colors.primary.purple} />
                            <Text style={styles.infoText}>{members.length} Anggota</Text>
                        </View>
                        <View style={[styles.infoItem, { borderLeftWidth: 1, borderLeftColor: colors.neutral.gray200, paddingLeft: spacing.md }]}>
                            <Ionicons name="git-compare" size={20} color={colors.primary.purple} />
                            <Text style={styles.infoText}>
                                {group.distribution_type === 'Equal' ? 'Dibagi Rata' : 'Kontribusi'}
                            </Text>
                        </View>
                    </View>
                    {
                        group.deadline && (
                            <View style={[styles.infoRow, { marginTop: spacing.sm }]}>
                                <View style={styles.infoItem}>
                                    <Ionicons name="calendar-outline" size={20} color={colors.primary.purple} />
                                    <Text style={styles.infoText}>
                                        Deadline: {new Date(group.deadline).toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' })}
                                    </Text>
                                </View>
                            </View>
                        )
                    }
                    {
                        group.caption && (
                            <View style={styles.captionContainer}>
                                <Ionicons name="information-circle-outline" size={18} color={colors.neutral.gray500} />
                                <Text style={styles.captionText}>{group.caption}</Text>
                            </View>
                        )
                    }
                </View >

                {/* Action buttons - Circular horizontal layout */}
                <View style={styles.actionButtons}>
                    {isMember ? (
                        <>
                            <Pressable
                                style={styles.circleButtonContainer}
                                onPress={() => setContributeModalVisible(true)}
                                disabled={targetReached || deadlinePassed || isCompleted}
                            >
                                {(targetReached || deadlinePassed || isCompleted) ? (
                                    <View style={[styles.circleButton, styles.circleButtonDisabled]}>
                                        <Ionicons name="wallet-outline" size={24} color={colors.neutral.gray400} />
                                    </View>
                                ) : (
                                    <LinearGradient
                                        colors={gradients.primary}
                                        start={{ x: 0, y: 0 }}
                                        end={{ x: 1, y: 1 }}
                                        style={[styles.circleButton, { borderWidth: 0 }]}
                                    >
                                        <Ionicons name="wallet-outline" size={24} color={colors.neutral.white} />
                                    </LinearGradient>
                                )}
                                <Text style={[
                                    styles.circleButtonLabel,
                                    (targetReached || deadlinePassed || isCompleted)
                                    && styles.circleButtonLabelDisabled
                                ]}>Nabung</Text>
                            </Pressable>

                            <Pressable
                                style={styles.circleButtonContainer}
                                onPress={() => setWithdrawModalVisible(true)}
                                disabled={!isAdmin || isCompleted}
                            >
                                <View style={[styles.circleButton, (isAdmin && !isCompleted) ? styles.circleButtonSecondary : styles.circleButtonDisabled]}>
                                    <Ionicons name="cash-outline" size={24} color={(isAdmin && !isCompleted) ? colors.primary.purple : colors.neutral.gray400} />
                                </View>
                                <Text style={[styles.circleButtonLabel, (!isAdmin || isCompleted) && styles.circleButtonLabelDisabled]}>Cairkan</Text>
                            </Pressable>

                            <Pressable
                                style={styles.circleButtonContainer}
                                onPress={() => setShareModalVisible(true)}
                            >
                                <View style={[styles.circleButton, styles.circleButtonSecondary]}>
                                    <Ionicons name="share-social-outline" size={24} color={colors.primary.purple} />
                                </View>
                                <Text style={styles.circleButtonLabel}>Bagikan</Text>
                            </Pressable>

                            <Pressable
                                style={styles.circleButtonContainer}
                                onPress={() => router.push(`/group/${id}/edit?memberOnly=${!isAdmin}`)}
                                disabled={isCompleted}
                            >
                                <View style={[styles.circleButton, isCompleted ? styles.circleButtonDisabled : styles.circleButtonSecondary]}>
                                    <Ionicons name="create-outline" size={24} color={isCompleted ? colors.neutral.gray400 : colors.primary.purple} />
                                </View>
                                <Text style={[styles.circleButtonLabel, isCompleted && styles.circleButtonLabelDisabled]}>Edit</Text>
                            </Pressable>

                            {isAdmin && (isCompleted || verifiedTotal === 0) && (
                                <Pressable
                                    style={styles.circleButtonContainer}
                                    onPress={handleDeleteGroup}
                                >
                                    <View style={[styles.circleButton, { backgroundColor: colors.error }]}>
                                        <Ionicons name="trash-outline" size={24} color={colors.neutral.white} />
                                    </View>
                                    <Text style={[styles.circleButtonLabel, { color: colors.error }]}>Hapus</Text>
                                </Pressable>
                            )}
                        </>
                    ) : (
                        <Pressable
                            style={styles.joinButtonContainer}
                            onPress={handleJoinGroup}
                            disabled={hasRequested || isCompleted}
                        >
                            <LinearGradient
                                colors={hasRequested || isCompleted ? [colors.neutral.gray300, colors.neutral.gray400] : gradients.primary}
                                start={{ x: 0, y: 0 }}
                                end={{ x: 1, y: 0 }}
                                style={styles.joinButton}
                            >
                                <Ionicons
                                    name={hasRequested ? "time-outline" : "person-add-outline"}
                                    size={20}
                                    color={colors.neutral.white}
                                />
                                <Text style={styles.joinButtonText}>
                                    {isCompleted ? 'Grup Selesai' : hasRequested ? 'Menunggu Persetujuan' : 'Gabung Grup'}
                                </Text>
                            </LinearGradient>
                        </Pressable>
                    )}
                </View>

                {/* Tabbed Section */}
                < View style={styles.tabsContainer} >
                    <View style={styles.tabHeader}>
                        {['members', 'verification', 'history'].filter(t => t !== 'verification' || isMember).map((tab) => {
                            const isActive = activeTab === tab;
                            const label = tab === 'members' ? 'Anggota' :
                                tab === 'verification' ? 'Verifikasi' : 'Riwayat';
                            const showBadge = tab === 'verification' && (
                                (isAdmin && contributions.filter(c => c.status === 'pending').length > 0) ||
                                (isAdmin && members.filter(m => m.status === 'pending').length > 0) ||
                                (groupWithdrawals.filter(w => w.recipient_id === user?.id && w.status === 'pending').length > 0)
                            );
                            const badgeCount = (isAdmin ? contributions.filter(c => c.status === 'pending').length : 0) +
                                (isAdmin ? members.filter(m => m.status === 'pending').length : 0) +
                                groupWithdrawals.filter(w => w.recipient_id === user?.id && w.status === 'pending').length;

                            return (
                                <Pressable
                                    key={tab}
                                    style={{ flex: 1 }}
                                    onPress={() => setActiveTab(tab as any)}
                                >
                                    {isActive ? (
                                        <LinearGradient
                                            colors={gradients.primary}
                                            start={{ x: 0, y: 0 }}
                                            end={{ x: 1, y: 1 }}
                                            style={[styles.tabButton, styles.tabButtonActive, { backgroundColor: 'transparent' }]}
                                        >
                                            <Text style={[styles.tabButtonText, { color: colors.neutral.white }]}>
                                                {label}
                                            </Text>
                                            {showBadge && (
                                                <View style={[styles.badgeCount, { backgroundColor: colors.neutral.white }]}>
                                                    <Text style={[styles.badgeCountText, { color: '#5B21B6' }]}>
                                                        {badgeCount}
                                                    </Text>
                                                </View>
                                            )}
                                        </LinearGradient>
                                    ) : (
                                        <View style={styles.tabButton}>
                                            <Text style={styles.tabButtonText}>
                                                {label}
                                            </Text>
                                            {showBadge && (
                                                <View style={styles.badgeCount}>
                                                    <Text style={styles.badgeCountText}>
                                                        {badgeCount}
                                                    </Text>
                                                </View>
                                            )}
                                        </View>
                                    )}
                                </Pressable>
                            );
                        })}
                    </View>

                    {
                        activeTab === 'members' ? (
                            <View style={styles.tabContent}>
                                <View style={styles.listHeader}>
                                    <Text style={styles.sectionTitle}>Daftar Anggota</Text>
                                    {isMember && (
                                        <Pressable
                                            style={styles.inviteButton}
                                            onPress={() => setInviteModalVisible(true)}
                                        >
                                            <Ionicons name="person-add" size={16} color={colors.primary.purple} />
                                            <Text style={styles.inviteButtonText}>Undang</Text>
                                        </Pressable>
                                    )}
                                </View>

                                {members
                                    .filter((m: any) => isAdmin || m.status === 'approved' || !m.status)
                                    .map((member: any) => {
                                        const savedAmount = getMemberSavingAmount(member.user_id);
                                        const approvedMembersCount = members.filter((m: any) => m.status === 'approved').length || 1;
                                        const individualTarget = group.distribution_type === 'Equal'
                                            ? Number(group.target_amount) / approvedMembersCount
                                            : 0;
                                        const memberProgress = individualTarget > 0
                                            ? (savedAmount / individualTarget) * 100
                                            : 0;

                                        return (
                                            <View key={member.id} style={styles.memberCardVertical}>
                                                <BlurView intensity={60} tint="light" style={styles.glassBlur} />
                                                <View style={styles.memberTopRow}>
                                                    <Avatar
                                                        avatarUrl={member.profiles?.avatar_url}
                                                        name={member.profiles?.full_name || 'User'}
                                                        size={40}
                                                    />
                                                    <View style={styles.memberInfoCol}>
                                                        <Text style={styles.memberNameText}>
                                                            {member.profiles?.full_name || 'Almarhum/Almarhumah'}
                                                            {member.user_id === user?.id && " (Anda)"}
                                                        </Text>
                                                        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                                                            <Text style={styles.memberRoleTag}>
                                                                {member.role === 'admin' ? 'Pemilik Grup' : 'Anggota'}
                                                            </Text>
                                                            {member.status === 'invited' && (
                                                                <View style={styles.memberStatusTag}>
                                                                    <Text style={[styles.memberStatusText, { color: colors.neutral.gray600 }]}>Diundang</Text>
                                                                </View>
                                                            )}
                                                            {member.status === 'pending' && (
                                                                <View style={[styles.memberStatusTag, { backgroundColor: colors.warning + '20' }]}>
                                                                    <Text style={[styles.memberStatusText, { color: colors.warning }]}>Menunggu</Text>
                                                                </View>
                                                            )}
                                                        </View>
                                                    </View>
                                                    <View style={styles.memberSavingsCol}>
                                                        <Text style={styles.savingsLabel}>Tersimpan</Text>
                                                        <Text style={styles.savingsValue}>{formatCurrency(savedAmount)}</Text>
                                                    </View>
                                                </View>

                                                {group.distribution_type === 'Equal' && member.status === 'approved' && (
                                                    <View style={styles.memberProgressArea}>
                                                        <View style={styles.memberProgressBar}>
                                                            <View style={[styles.memberProgressFill, { width: `${Math.min(memberProgress, 100)}%` }]} />
                                                        </View>
                                                        <View style={styles.progressLabels}>
                                                            <Text style={styles.progressSubtext}>Target: {formatCurrency(individualTarget)}</Text>
                                                            <Text style={styles.progressPercentText}>{memberProgress.toFixed(0)}%</Text>
                                                        </View>
                                                    </View>
                                                )}
                                            </View>
                                        );
                                    })}
                            </View>
                        ) : activeTab === 'verification' ? (
                            <View style={styles.tabContent}>
                                <View style={styles.filterContainer}>
                                    <Text style={styles.sectionTitle}>Pusat Aksi</Text>
                                    {pendingActions.length > 0 && (
                                        <View style={styles.actionBadge}>
                                            <Text style={styles.actionBadgeText}>{pendingActions.length} Pending</Text>
                                        </View>
                                    )}
                                </View>

                                {pendingActions.length === 0 ? (
                                    <View style={styles.emptyState}>
                                        <Ionicons name="checkmark-circle-outline" size={48} color={colors.neutral.gray300} />
                                        <Text style={styles.emptyText}>Semua tugas selesai!</Text>
                                    </View>
                                ) : (
                                    pendingActions.map((action: any) => (
                                        <View key={`${action.type}-${action.id}`} style={styles.historyCard}>
                                            <BlurView intensity={60} tint="light" style={styles.glassBlur} />
                                            <Pressable
                                                style={{ flex: 1, flexDirection: 'row', alignItems: 'center' }}
                                                onPress={() => {
                                                    if (action.type === 'contribution') {
                                                        setSelectedContribution(action);
                                                        setAdminVerifyVisible(true);
                                                    } else if (action.type === 'withdrawal') {
                                                        setSelectedWithdrawal(action);
                                                        setConfirmReceiveVisible(true);
                                                    }
                                                }}
                                                disabled={action.type === 'join_request'}
                                            >
                                                <View style={styles.historyIconContainer}>
                                                    <Ionicons
                                                        name={
                                                            action.type === 'contribution' ? "wallet-outline" :
                                                                action.type === 'withdrawal' ? "cash-outline" : "person-add-outline"
                                                        }
                                                        size={24}
                                                        color={colors.primary.purple}
                                                    />
                                                </View>
                                                <View style={styles.historyInfo}>
                                                    <Text style={styles.historyTitle}>
                                                        {action.type === 'contribution' ? 'Verifikasi Tabungan' :
                                                            action.type === 'withdrawal' ? 'Konfirmasi Pencairan' : 'Permintaan Bergabung'}
                                                    </Text>
                                                    <Text style={styles.historyActor}>
                                                        {action.type === 'contribution' ? action.profiles?.full_name :
                                                            action.type === 'withdrawal' ? 'Cek Status' : action.profiles?.full_name}
                                                    </Text>
                                                    <Text style={styles.historyDate}>
                                                        {new Date(action.created_at).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}
                                                    </Text>
                                                </View>

                                                {action.type !== 'join_request' && (
                                                    <View style={styles.historyAmountContainer}>
                                                        <Text style={[styles.historyAmount, { color: action.type === 'contribution' ? colors.success : colors.primary.purple }]}>
                                                            {formatCurrency(action.amount)}
                                                        </Text>
                                                        <View style={styles.pendingTag}>
                                                            <Text style={styles.pendingTagText}>Klik Verifikasi</Text>
                                                        </View>
                                                    </View>
                                                )}
                                            </Pressable>

                                            {action.type === 'join_request' && (
                                                <View style={styles.actionButtonsRowSmall}>
                                                    <Pressable
                                                        style={styles.rejectButtonSmall}
                                                        onPress={() => handleRespondToGroupRequest(action.id, 'rejected')}
                                                    >
                                                        <Ionicons name="close" size={16} color={colors.error} />
                                                    </Pressable>
                                                    <Pressable
                                                        style={styles.acceptButtonSmall}
                                                        onPress={() => handleRespondToGroupRequest(action.id, 'approved')}
                                                    >
                                                        <Ionicons name="checkmark" size={16} color={colors.neutral.white} />
                                                    </Pressable>
                                                </View>
                                            )}

                                            {action.type !== 'join_request' && (
                                                <Ionicons name="chevron-forward" size={18} color={colors.neutral.gray300} style={{ marginLeft: spacing.xs }} />
                                            )}
                                        </View>
                                    ))
                                )}
                            </View>
                        ) : (
                            <View style={styles.tabContent}>
                                <View style={styles.filterContainer}>
                                    <Text style={styles.sectionTitle}>Riwayat Grup</Text>
                                    <View style={{ flexDirection: 'row', gap: 8 }}>
                                        <Pressable
                                            style={styles.filterDropdown}
                                            onPress={() => setShowHistoryFilterDropdown(!showHistoryFilterDropdown)}
                                        >
                                            <Ionicons name="filter-outline" size={16} color={colors.primary.purple} />
                                            <Text style={styles.filterText}>
                                                {historyFilter === 'all' ? 'Semua' :
                                                    historyFilter === 'simpanan' ? 'Simpanan' :
                                                        historyFilter === 'pencairan' ? 'Pencairan' : 'Anggota'}
                                            </Text>
                                        </Pressable>
                                        <Pressable
                                            style={styles.filterDropdown}
                                            onPress={() => setHistorySort(prev => prev === 'desc' ? 'asc' : 'desc')}
                                        >
                                            <Ionicons name={historySort === 'desc' ? "arrow-down" : "arrow-up"} size={16} color={colors.primary.purple} />
                                            <Text style={styles.filterText}>{historySort === 'desc' ? 'Terbaru' : 'Terlama'}</Text>
                                        </Pressable>
                                    </View>
                                </View>

                                {showHistoryFilterDropdown && (
                                    <View style={styles.filterOptions}>
                                        {['all', 'simpanan', 'pencairan', 'anggota'].map((f) => (
                                            <Pressable
                                                key={f}
                                                style={[styles.filterOption, historyFilter === f && styles.filterOptionActive]}
                                                onPress={() => {
                                                    setHistoryFilter(f as any);
                                                    setShowHistoryFilterDropdown(false);
                                                }}
                                            >
                                                <Text style={[styles.filterOptionText, historyFilter === f && styles.filterOptionTextActive]}>
                                                    {f === 'all' ? 'Semua Riwayat' :
                                                        f === 'simpanan' ? 'Hanya Simpanan' :
                                                            f === 'pencairan' ? 'Hanya Pencairan' : 'Data Anggota'}
                                                </Text>
                                            </Pressable>
                                        ))}
                                    </View>
                                )}

                                {historyFeed.length === 0 ? (
                                    <View style={styles.emptyState}>
                                        <Ionicons name="calendar-outline" size={48} color={colors.neutral.gray300} />
                                        <Text style={styles.emptyText}>Belum ada riwayat</Text>
                                    </View>
                                ) : (
                                    historyFeed.map((event: any) => (
                                        <Pressable
                                            key={event.id}
                                            style={styles.historyCard}
                                            onPress={() => {
                                                if (event.type === 'simpanan') {
                                                    setSelectedContribution(event.originalData);
                                                    setAdminVerifyVisible(true);
                                                } else if (event.type === 'pencairan') {
                                                    setSelectedWithdrawal(event.originalData);
                                                    setConfirmReceiveVisible(true);
                                                }
                                            }}
                                        >
                                            <BlurView intensity={60} tint="light" style={styles.glassBlur} />
                                            <View style={[styles.historyIconContainer, { backgroundColor: (event.type === 'simpanan' || event.type === 'pencairan') ? colors.primary.purple + '15' : colors.neutral.gray100 }]}>
                                                <Ionicons
                                                    name={event.type === 'simpanan' ? "wallet-outline" : event.type === 'pencairan' ? "cash-outline" : "person-add-outline"}
                                                    size={20}
                                                    color={(event.type === 'simpanan' || event.type === 'pencairan') ? colors.primary.purple : colors.neutral.gray600}
                                                />
                                            </View>
                                            <View style={styles.historyInfo}>
                                                <Text style={styles.historyTitle}>{event.title}</Text>
                                                <Text style={styles.historyActor}>{event.actor}</Text>
                                                <Text style={styles.historyDate}>
                                                    {new Date(event.date).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' })}
                                                </Text>
                                            </View>
                                            {event.amount && (
                                                <View style={styles.historyAmountContainer}>
                                                    <Text style={[styles.historyAmount, { color: (event.type === 'simpanan' || event.type === 'pencairan') ? colors.primary.purple : colors.neutral.gray600 }]}>
                                                        {formatCurrency(event.amount)}
                                                    </Text>
                                                </View>
                                            )}
                                        </Pressable>
                                    ))
                                )}
                            </View>
                        )
                    }
                </View >

                <NabungSekarangModal
                    visible={contributeModalVisible}
                    onClose={() => setContributeModalVisible(false)}
                    group={group}
                    userId={user?.id || ''}
                    onProceed={() => {
                        setContributeModalVisible(false);
                        setSubmitProofVisible(true);
                    }}
                />

                <SubmitProofModal
                    visible={submitProofVisible}
                    onClose={() => setSubmitProofVisible(false)}
                    onSubmit={handleContribute}
                    loading={loading}
                />

                <AdminVerifyModal
                    visible={adminVerifyVisible}
                    onClose={() => {
                        setAdminVerifyVisible(false);
                        setSelectedContribution(null);
                    }}
                    contribution={selectedContribution}
                    onApprove={handleApproveContribution}
                    onReject={handleRejectContribution}
                    isAdmin={isAdmin}
                />

                <CairkanTabunganModal
                    visible={withdrawModalVisible}
                    onClose={() => setWithdrawModalVisible(false)}
                    group={group}
                    verifiedTotal={verifiedTotal}
                    members={members}
                    contributions={contributions}
                    adminId={user?.id}
                    onInitiate={() => {
                        setWithdrawModalVisible(false);
                        setAdminUploadProofVisible(true);
                    }}
                />

                <AdminUploadWithdrawalProofModal
                    visible={adminUploadProofVisible}
                    onClose={() => setAdminUploadProofVisible(false)}
                    members={members}
                    distributionAmounts={members.reduce((acc, member) => {
                        if (group.distribution_type?.toLowerCase() === 'equal') {
                            acc[member.user_id] = verifiedTotal / (members.length || 1);
                        } else {
                            const memberTotal = contributions
                                .filter((c: any) => c.user_id === member.user_id && c.status === 'approved')
                                .reduce((sum: number, c: any) => sum + Number(c.amount), 0);
                            acc[member.user_id] = memberTotal;
                        }
                        return acc;
                    }, {} as { [key: string]: number })}
                    onSubmit={async (proofs) => {
                        setLoading(true);
                        try {
                            const allWithdrawals = await Promise.all(proofs.map(async (p) => {
                                const publicUrl = await uploadFile(p.proofUrl, `withdrawal_${p.memberId}`);
                                return {
                                    group_id: group.id,
                                    admin_id: user?.id || '',
                                    amount: p.amount,
                                    recipient_id: p.memberId,
                                    proof_url: publicUrl,
                                    status: 'pending',
                                    notes: 'Pencairan dana grup',
                                    created_at: new Date().toISOString()
                                };
                            }));

                            await contributionService.createWithdrawalBatch(allWithdrawals);

                            if (group.status === 'withdrawing') {
                                await groupService.updateGroup(group.id, { status: 'distributing' });
                            }

                            setAdminUploadProofVisible(false);
                            showAlert('Sukses', 'Bukti transfer berhasil diupload.', 'success');
                            loadGroupData();
                        } catch (error) {
                            console.error('Error creating withdrawals:', error);
                            showAlert('Error', 'Gagal memproses bukti transfer', 'destructive');
                        } finally {
                            setLoading(false);
                        }
                    }}
                    loading={loading}
                />

                <MemberConfirmReceiveModal
                    visible={confirmReceiveVisible}
                    onClose={() => {
                        setConfirmReceiveVisible(false);
                        setSelectedWithdrawal(null);
                    }}
                    amount={selectedWithdrawal?.amount || userWithdrawal?.amount || 0}
                    proofUrl={selectedWithdrawal?.proof_url || userWithdrawal?.proof_url}
                    title={selectedWithdrawal?.recipient_id === user?.id || (userWithdrawal && !selectedWithdrawal) ? 'Konfirmasi Penerimaan' : 'Detail Pengiriman'}
                    showButtons={selectedWithdrawal ? (selectedWithdrawal.recipient_id === user?.id && selectedWithdrawal.status === 'pending') : (!!userWithdrawal && userWithdrawal.status === 'pending')}
                    onConfirm={async () => {
                        const wid = selectedWithdrawal?.id || userWithdrawal?.id;
                        if (!wid) return;
                        try {
                            await contributionService.confirmWithdrawalReceipt(wid);
                            setConfirmReceiveVisible(false);
                            setSelectedWithdrawal(null);
                            showAlert('Sukses', 'Terima kasih atas konfirmasinya!', 'success');
                            loadGroupData();
                        } catch (error) {
                            console.error('Error confirming receipt:', error);
                            showAlert('Error', 'Gagal mengonfirmasi penerimaan.', 'destructive');
                        }
                    }}
                    onReportIssue={() => {
                        showAlert('Laporkan Masalah', 'Silakan hubungi admin grup untuk melaporkan masalah.');
                        setConfirmReceiveVisible(false);
                    }}
                />

                <ShareModal
                    visible={shareModalVisible}
                    onClose={() => setShareModalVisible(false)}
                    groupId={group.id}
                    groupTitle={group.title}
                />

                <FriendSelectionModal
                    visible={inviteModalVisible}
                    onClose={() => setInviteModalVisible(false)}
                    onInvite={handleInviteFriends}
                />

                <CustomAlertModal
                    visible={alertConfig.visible}
                    title={alertConfig.title}
                    message={alertConfig.message}
                    onConfirm={hideAlert}
                    onCancel={hideAlert}
                    type={alertConfig.type}
                    confirmText="OK"
                    cancelText=""
                />

                <ConfirmDialog
                    visible={deleteConfirmVisible}
                    title="Hapus Grup"
                    message="Apakah Anda yakin ingin menghapus grup ini? Tindakan ini tidak dapat dibatalkan."
                    confirmText="Hapus"
                    cancelText="Batal"
                    onConfirm={confirmDeleteGroup}
                    onCancel={() => setDeleteConfirmVisible(false)}
                    type="destructive"
                    icon="trash-outline"
                />
            </ScrollView>
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: colors.neutral.gray50,
    },
    loadingContainer: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        backgroundColor: colors.neutral.gray50,
    },
    errorContainer: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        padding: spacing.xl,
    },
    errorText: {
        fontSize: typography.fontSizes.lg,
        color: colors.neutral.gray600,
        marginBottom: spacing.lg,
    },
    backButton: {
        backgroundColor: colors.primary.purple,
        paddingHorizontal: spacing.xl,
        paddingVertical: spacing.md,
        borderRadius: borderRadius.lg,
    },
    backButtonText: {
        color: colors.neutral.white,
        fontSize: typography.fontSizes.base,
        fontWeight: typography.fontWeights.semibold as any,
    },
    scrollView: {
        flex: 1,
    },
    scrollContent: {
        paddingBottom: spacing.xl,
    },
    carouselContainer: {
        marginBottom: spacing.md,
    },
    carousel: {
        marginBottom: spacing.sm,
    },
    carouselSlide: {
        width: SCREEN_WIDTH,
        paddingHorizontal: spacing.md,
    },
    progressCard: {
        backgroundColor: 'rgba(255, 255, 255, 0.5)',
        borderColor: 'rgba(255, 255, 255, 0.4)',
        borderWidth: 0.3,
        borderRadius: borderRadius.xl,
        padding: spacing.lg,
        ...shadows.md,
        height: 200,
        justifyContent: 'center',
        overflow: 'hidden',
    },
    progressLabel: {
        fontSize: typography.fontSizes.sm,
        color: colors.neutral.gray600,
        marginBottom: spacing.xs,
    },
    progressAmount: {
        fontSize: typography.fontSizes['4xl'],
        fontWeight: typography.fontWeights.bold as any,
        color: colors.neutral.gray900,
    },
    progressTarget: {
        fontSize: typography.fontSizes.sm,
        color: colors.neutral.gray500,
        marginBottom: spacing.md,
    },
    progressBarContainer: {
        marginTop: spacing.sm,
    },
    progressBar: {
        height: 10,
        backgroundColor: colors.neutral.gray200,
        borderRadius: borderRadius.full,
        overflow: 'hidden',
        marginBottom: spacing.xs,
    },
    progressFill: {
        height: '100%',
        backgroundColor: colors.primary.purple,
    },
    progressPercentage: {
        fontSize: typography.fontSizes.xs,
        fontWeight: typography.fontWeights.semibold as any,
        color: colors.primary.purple,
        textAlign: 'right',
    },
    mediaImage: {
        width: '100%',
        height: 200,
        borderRadius: borderRadius.xl,
        backgroundColor: colors.neutral.gray100,
    },
    indicators: {
        flexDirection: 'row',
        justifyContent: 'center',
        gap: spacing.xs,
        marginTop: spacing.xs,
    },
    indicator: {
        width: 6,
        height: 6,
        borderRadius: 3,
        backgroundColor: colors.neutral.gray300,
    },
    indicatorActive: {
        backgroundColor: colors.primary.purple,
        width: 18,
    },
    // Glass Effect Utilities
    glassCard: {
        backgroundColor: 'rgba(255, 255, 255, 0.5)',
        borderColor: 'rgba(255, 255, 255, 0.4)',
        borderWidth: 0.3,
    },
    glassBlur: {
        ...StyleSheet.absoluteFillObject,
        borderRadius: borderRadius.xl,
    },
    infoCard: {
        borderRadius: borderRadius.xl,
        padding: spacing.lg,
        marginHorizontal: spacing.md,
        marginBottom: spacing.md,
        backgroundColor: 'rgba(255, 255, 255, 0.5)',
        borderColor: 'rgba(255, 255, 255, 0.4)',
        borderWidth: 0.3,
        ...shadows.sm,
        overflow: 'hidden',
    },
    infoRow: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: spacing.md,
    },
    infoItem: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: spacing.sm,
        flex: 1,
    },
    infoText: {
        fontSize: typography.fontSizes.sm,
        color: colors.neutral.gray700,
        fontWeight: typography.fontWeights.medium as any,
    },
    captionContainer: {
        flexDirection: 'row',
        gap: spacing.sm,
        alignItems: 'flex-start',
    },
    captionText: {
        fontSize: typography.fontSizes.sm,
        color: colors.neutral.gray600,
        lineHeight: 20,
        flex: 1,
    },
    actionButtons: {
        flexDirection: 'row',
        justifyContent: 'space-around',
        alignItems: 'flex-start',
        paddingHorizontal: spacing.md,
        marginBottom: spacing.lg,
    },
    circleButtonContainer: {
        alignItems: 'center',
        justifyContent: 'center',
        gap: spacing.xs,
    },
    circleButton: {
        width: 56,
        height: 56,
        borderRadius: 28,
        alignItems: 'center',
        justifyContent: 'center',
        ...shadows.md,
    },
    circleButtonPrimary: {
        backgroundColor: colors.primary.purple,
    },
    circleButtonSecondary: {
        backgroundColor: colors.neutral.white,
        borderWidth: 1,
        borderColor: colors.neutral.gray200,
    },
    circleButtonDisabled: {
        backgroundColor: colors.neutral.gray100,
        borderWidth: 1,
        borderColor: colors.neutral.gray200,
        elevation: 0,
        shadowOpacity: 0,
    },
    circleButtonLabel: {
        fontSize: typography.fontSizes.xs,
        fontWeight: typography.fontWeights.medium as any,
        color: colors.neutral.gray700,
        marginTop: 4,
    },
    circleButtonLabelDisabled: {
        color: colors.neutral.gray400,
    },
    tabsContainer: {
        marginHorizontal: spacing.md,
    },
    tabHeader: {
        flexDirection: 'row',
        backgroundColor: 'rgba(255, 255, 255, 0.2)',
        borderColor: 'rgba(255, 255, 255, 0.1)',
        borderWidth: 0.5,
        borderRadius: borderRadius.lg,
        padding: 4,
        marginBottom: spacing.md,
        overflow: 'hidden',
    },
    tabButton: {
        flex: 1,
        paddingVertical: spacing.sm,
        alignItems: 'center',
        borderRadius: borderRadius.md,
    },
    tabButtonActive: {
        backgroundColor: colors.neutral.white,
        ...shadows.sm,
    },
    tabButtonText: {
        fontSize: typography.fontSizes.sm,
        color: colors.neutral.gray600,
        fontWeight: typography.fontWeights.semibold as any,
    },
    tabButtonTextActive: {
        color: colors.primary.purple,
    },
    tabContent: {
        paddingBottom: spacing.xl,
    },
    listHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: spacing.md,
    },
    sectionTitle: {
        fontSize: typography.fontSizes.lg,
        fontWeight: typography.fontWeights.bold as any,
        color: colors.neutral.gray900,
    },
    inviteButton: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 4,
        backgroundColor: colors.primary.pinkLight,
        paddingHorizontal: spacing.md,
        paddingVertical: spacing.xs,
        borderRadius: borderRadius.full,
    },
    inviteButtonText: {
        fontSize: typography.fontSizes.xs,
        fontWeight: typography.fontWeights.bold as any,
        color: colors.primary.purple,
    },
    memberCardVertical: {
        backgroundColor: 'rgba(255, 255, 255, 0.5)',
        borderColor: 'rgba(255, 255, 255, 0.2)',
        borderWidth: 0.5,
        borderRadius: borderRadius.xl,
        padding: spacing.md,
        marginBottom: spacing.md,
        ...shadows.sm,
        overflow: 'hidden',
    },
    memberTopRow: {
        flexDirection: 'row',
        alignItems: 'center',
    },
    memberAvatarSmall: {
        width: 44,
        height: 44,
        borderRadius: 22,
        backgroundColor: colors.primary.pinkLight,
        alignItems: 'center',
        justifyContent: 'center',
        marginRight: spacing.md,
    },
    memberInfoCol: {
        flex: 1,
    },
    memberNameText: {
        fontSize: typography.fontSizes.base,
        fontWeight: typography.fontWeights.bold as any,
        color: colors.neutral.gray900,
    },
    memberRoleTag: {
        fontSize: typography.fontSizes.xs,
        color: colors.neutral.gray500,
    },
    memberStatusTag: {
        paddingHorizontal: 6,
        paddingVertical: 2,
        borderRadius: 4,
        backgroundColor: colors.neutral.gray100,
    },
    memberStatusText: {
        fontSize: 10,
        fontWeight: typography.fontWeights.medium as any,
    },
    memberSavingsCol: {
        alignItems: 'flex-end',
    },
    savingsLabel: {
        fontSize: 10,
        color: colors.neutral.gray500,
        textTransform: 'uppercase',
    },
    savingsValue: {
        fontSize: typography.fontSizes.sm,
        fontWeight: typography.fontWeights.bold as any,
        color: colors.success,
    },
    memberProgressArea: {
        marginTop: spacing.md,
        paddingTop: spacing.sm,
        borderTopWidth: 1,
        borderTopColor: colors.neutral.gray50,
    },
    memberProgressBar: {
        height: 6,
        backgroundColor: colors.neutral.gray100,
        borderRadius: 3,
        overflow: 'hidden',
        marginBottom: 4,
    },
    memberProgressFill: {
        height: '100%',
        backgroundColor: colors.primary.purple,
    },
    progressLabels: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
    },
    progressSubtext: {
        fontSize: 10,
        color: colors.neutral.gray500,
    },
    progressPercentText: {
        fontSize: 10,
        fontWeight: typography.fontWeights.bold as any,
        color: colors.primary.purple,
    },
    contributionCard: {
        backgroundColor: colors.neutral.white,
        borderRadius: borderRadius.xl,
        padding: spacing.md,
        marginBottom: spacing.sm,
        ...shadows.sm,
    },
    contributionHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'flex-start',
        marginBottom: spacing.xs,
    },
    contributionAmount: {
        fontSize: typography.fontSizes.lg,
        fontWeight: typography.fontWeights.bold as any,
        color: colors.neutral.gray900,
    },
    contributionUser: {
        fontSize: typography.fontSizes.xs,
        color: colors.neutral.gray600,
    },
    contributionDate: {
        fontSize: 10,
        color: colors.neutral.gray400,
        marginTop: 4,
    },
    statusBadge: {
        paddingHorizontal: spacing.sm,
        paddingVertical: 2,
        borderRadius: borderRadius.full,
    },
    statusApproved: { backgroundColor: colors.success + '15' },
    statusPending: { backgroundColor: colors.warning + '15' },
    statusRejected: { backgroundColor: colors.error + '15' },
    statusText: {
        fontSize: 10,
        fontWeight: typography.fontWeights.bold as any,
    },
    emptyState: {
        alignItems: 'center',
        justifyContent: 'center',
        padding: spacing.xl,
        opacity: 0.5,
    },
    emptyText: {
        marginTop: spacing.sm,
        fontSize: typography.fontSizes.sm,
        color: colors.neutral.gray500,
    },
    badgeCount: {
        position: 'absolute',
        top: -6,
        right: -6,
        backgroundColor: colors.error,
        borderRadius: 10,
        minWidth: 20,
        height: 20,
        alignItems: 'center',
        justifyContent: 'center',
        paddingHorizontal: 4,
    },
    badgeCountText: {
        color: colors.neutral.white,
        fontSize: 11,
        fontWeight: typography.fontWeights.bold as any,
    },
    verificationCard: {
        backgroundColor: colors.neutral.white,
        borderRadius: borderRadius.lg,
        padding: spacing.md,
        marginBottom: spacing.sm,
        borderWidth: 1,
        borderColor: colors.neutral.gray100,
    },
    verificationHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: spacing.md,
    },
    verificationAvatar: {
        width: 40,
        height: 40,
        borderRadius: 20,
        backgroundColor: colors.primary.pinkLight,
        alignItems: 'center',
        justifyContent: 'center',
        marginRight: spacing.sm,
    },
    avatarText: {
        fontSize: typography.fontSizes.base,
        fontWeight: typography.fontWeights.bold as any,
        color: colors.primary.purple,
    },
    verificationName: {
        fontSize: typography.fontSizes.base,
        fontWeight: typography.fontWeights.semibold as any,
        color: colors.neutral.gray900,
    },
    verificationDate: {
        fontSize: typography.fontSizes.xs,
        color: colors.neutral.gray500,
        marginTop: 2,
    },
    verificationAmount: {
        fontSize: typography.fontSizes.lg,
        fontWeight: typography.fontWeights.bold as any,
        color: colors.primary.purple,
    },
    verificationProofImage: {
        width: '100%',
        height: 160,
        borderRadius: borderRadius.lg,
        backgroundColor: colors.neutral.gray100,
        marginBottom: spacing.sm,
    },
    verificationActions: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
    },
    verificationActionText: {
        fontSize: typography.fontSizes.sm,
        color: colors.primary.purple,
        fontWeight: typography.fontWeights.medium as any,
    },
    historyCard: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: 'rgba(255, 255, 255, 0.5)',
        borderColor: 'rgba(255, 255, 255, 0.2)',
        borderWidth: 0.5,
        borderRadius: borderRadius.xl,
        padding: spacing.md,
        marginBottom: spacing.sm,
        ...shadows.sm,
        overflow: 'hidden',
    },
    historyIconContainer: {
        width: 44,
        height: 44,
        borderRadius: 22,
        backgroundColor: colors.neutral.gray100,
        alignItems: 'center',
        justifyContent: 'center',
        marginRight: spacing.md,
    },
    historyInfo: {
        flex: 1,
    },
    historyTitle: {
        fontSize: typography.fontSizes.sm,
        fontWeight: typography.fontWeights.bold as any,
        color: colors.neutral.gray900,
    },
    historyActor: {
        fontSize: typography.fontSizes.xs,
        color: colors.neutral.gray600,
        marginTop: 2,
    },
    historyDate: {
        fontSize: 10,
        color: colors.neutral.gray400,
        marginTop: 2,
    },
    historyAmountContainer: {
        alignItems: 'flex-end',
        justifyContent: 'center',
    },
    historyAmount: {
        fontSize: typography.fontSizes.sm,
        fontWeight: typography.fontWeights.bold as any,
    },
    pendingTag: {
        backgroundColor: colors.warning + '20',
        paddingHorizontal: 6,
        paddingVertical: 2,
        borderRadius: 4,
        marginTop: 4,
    },
    pendingTagText: {
        fontSize: 10,
        color: colors.warning,
        fontWeight: typography.fontWeights.bold as any,
    },
    actionBadge: {
        backgroundColor: colors.error,
        paddingHorizontal: 8,
        paddingVertical: 2,
        borderRadius: borderRadius.full,
    },
    actionBadgeText: {
        color: colors.neutral.white,
        fontSize: 10,
        fontWeight: typography.fontWeights.bold as any,
    },
    // Filter dropdown styles
    filterContainer: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: spacing.md,
    },
    filterDropdown: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 4,
        backgroundColor: colors.neutral.white,
        paddingHorizontal: spacing.md,
        paddingVertical: spacing.sm,
        borderRadius: borderRadius.lg,
        borderWidth: 1,
        borderColor: colors.neutral.gray200,
    },
    filterText: {
        fontSize: typography.fontSizes.sm,
        color: colors.primary.purple,
        fontWeight: typography.fontWeights.medium as any,
    },
    filterOptions: {
        backgroundColor: colors.neutral.white,
        borderRadius: borderRadius.lg,
        marginBottom: spacing.md,
        ...shadows.md,
        overflow: 'hidden',
    },
    filterOption: {
        paddingHorizontal: spacing.md,
        paddingVertical: spacing.sm,
        borderBottomWidth: 1,
        borderBottomColor: colors.neutral.gray100,
    },
    filterOptionActive: {
        backgroundColor: colors.primary.pinkLight,
    },
    filterOptionText: {
        fontSize: typography.fontSizes.sm,
        color: colors.neutral.gray700,
    },
    filterOptionTextActive: {
        color: colors.primary.purple,
        fontWeight: typography.fontWeights.semibold as any,
    },
    // Join Group Styles
    joinButtonContainer: {
        width: '100%',
        paddingHorizontal: spacing.md,
        marginTop: spacing.sm,
    },
    joinButton: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        paddingVertical: spacing.md,
        borderRadius: borderRadius.xl,
        gap: spacing.sm,
        ...shadows.md,
    },
    joinButtonText: {
        color: colors.neutral.white,
        fontSize: typography.fontSizes.base,
        fontWeight: typography.fontWeights.bold as any,
    },
    actionButtonsRowSmall: {
        flexDirection: 'row',
        gap: spacing.xs,
        alignItems: 'center',
    },
    acceptButtonSmall: {
        width: 32,
        height: 32,
        borderRadius: 16,
        backgroundColor: colors.success,
        alignItems: 'center',
        justifyContent: 'center',
        ...shadows.sm,
    },
    rejectButtonSmall: {
        width: 32,
        height: 32,
        borderRadius: 16,
        backgroundColor: colors.neutral.white,
        borderWidth: 1,
        borderColor: colors.error,
        alignItems: 'center',
        justifyContent: 'center',
        ...shadows.sm,
    },
});
