import { supabase } from '../lib/supabase';

export type NotificationType =
    | 'pending_verification'
    | 'pending_invitation'
    | 'pending_join_request'
    | 'pending_withdrawal_confirm'
    | 'friend_request'
    | 'friend_request_accepted'
    | 'friend_request_rejected'
    | 'contribution_approved'
    | 'contribution_rejected'
    | 'member_joined'
    | 'group_joined'
    | 'withdrawal_completed'
    | 'group_target_reached';

export interface NotificationItem {
    id: string;
    type: NotificationType;
    groupId?: string;
    groupName?: string;
    userId: string; // The user causing the action
    userName: string;
    userAvatar?: string;
    amount?: number;
    createdAt: string;
    isActionable: boolean; // Whether user can take action on this
}

export const notificationService = {
    /**
     * Fetches all notifications for a user - both actionable and informational.
     */
    async getUserNotifications(userId: string): Promise<NotificationItem[]> {
        const notifications: NotificationItem[] = [];
        const weekAgo = new Date();
        weekAgo.setDate(weekAgo.getDate() - 7);

        // ===== ACTIONABLE NOTIFICATIONS =====

        // 1. Fetch groups where the user is admin
        const { data: adminGroups, error: adminGroupError } = await supabase
            .from('groups')
            .select('id, title')
            .eq('admin_id', userId);

        if (!adminGroupError && adminGroups && adminGroups.length > 0) {
            const groupIds = adminGroups.map(g => g.id);

            // 1a. Pending Join Requests (Admin sees these)
            const { data: joinRequests } = await supabase
                .from('group_members')
                .select(`
                    id, joined_at, user_id, group_id,
                    profiles!group_members_user_id_fkey (full_name, avatar_url)
                `)
                .in('group_id', groupIds)
                .eq('status', 'pending');

            if (joinRequests) {
                joinRequests.forEach((req: any) => {
                    notifications.push({
                        id: req.id,
                        type: 'pending_join_request',
                        groupId: req.group_id,
                        groupName: adminGroups.find(g => g.id === req.group_id)?.title || 'Unknown',
                        userId: req.user_id,
                        userName: req.profiles?.full_name || 'User',
                        userAvatar: req.profiles?.avatar_url,
                        createdAt: req.joined_at,
                        isActionable: true,
                    });
                });
            }

            // 1b. Pending Contribution Verifications (Admin sees these)
            const { data: pendingContribs } = await supabase
                .from('contributions')
                .select(`
                    id, created_at, user_id, group_id, amount,
                    profiles!contributions_user_id_fkey (full_name, avatar_url)
                `)
                .in('group_id', groupIds)
                .eq('status', 'pending');

            if (pendingContribs) {
                pendingContribs.forEach((c: any) => {
                    notifications.push({
                        id: c.id,
                        type: 'pending_verification',
                        groupId: c.group_id,
                        groupName: adminGroups.find(g => g.id === c.group_id)?.title || 'Unknown',
                        userId: c.user_id,
                        userName: c.profiles?.full_name || 'User',
                        userAvatar: c.profiles?.avatar_url,
                        amount: Number(c.amount),
                        createdAt: c.created_at,
                        isActionable: true,
                    });
                });
            }

            // 1c. New members who joined (Admin info - last 7 days)
            const { data: newMembers } = await supabase
                .from('group_members')
                .select(`
                    id, joined_at, user_id, group_id,
                    profiles!group_members_user_id_fkey (full_name, avatar_url)
                `)
                .in('group_id', groupIds)
                .eq('status', 'approved')
                .neq('user_id', userId) // Not the admin themselves
                .gte('joined_at', weekAgo.toISOString());

            if (newMembers) {
                newMembers.forEach((m: any) => {
                    notifications.push({
                        id: `member_${m.id}`,
                        type: 'member_joined',
                        groupId: m.group_id,
                        groupName: adminGroups.find(g => g.id === m.group_id)?.title || 'Unknown',
                        userId: m.user_id,
                        userName: m.profiles?.full_name || 'User',
                        userAvatar: m.profiles?.avatar_url,
                        createdAt: m.joined_at,
                        isActionable: false,
                    });
                });
            }
        }

        // 2. Pending Invitations for the user (Actionable)
        const { data: invitations } = await supabase
            .from('group_members')
            .select(`
                id, joined_at, group_id,
                groups!group_members_group_id_fkey (title, admin_id, admin:profiles!groups_admin_id_fkey(full_name, avatar_url))
            `)
            .eq('user_id', userId)
            .eq('status', 'invited');

        if (invitations) {
            invitations.forEach((inv: any) => {
                notifications.push({
                    id: inv.id,
                    type: 'pending_invitation',
                    groupId: inv.group_id,
                    groupName: inv.groups?.title || 'Unknown',
                    userId: inv.groups?.admin_id || '',
                    userName: inv.groups?.admin?.full_name || 'Admin',
                    userAvatar: inv.groups?.admin?.avatar_url,
                    createdAt: inv.joined_at,
                    isActionable: true,
                });
            });
        }

        // 3. Pending Withdrawal Confirmations for the user (Actionable)
        const { data: pendingWithdrawals } = await supabase
            .from('withdrawals')
            .select(`
                id, created_at, group_id, amount,
                groups!withdrawals_group_id_fkey (title)
            `)
            .eq('recipient_id', userId)
            .eq('status', 'pending')
            .not('proof_url', 'is', null);

        if (pendingWithdrawals) {
            pendingWithdrawals.forEach((w: any) => {
                notifications.push({
                    id: w.id,
                    type: 'pending_withdrawal_confirm',
                    groupId: w.group_id,
                    groupName: w.groups?.title || 'Unknown',
                    userId: userId,
                    userName: 'Admin',
                    amount: Number(w.amount),
                    createdAt: w.created_at,
                    isActionable: true,
                });
            });
        }

        // ===== FRIEND NOTIFICATIONS =====

        // 3a. Recently joined groups (Informational - last 7 days)
        const { data: joinedGroups } = await supabase
            .from('group_members')
            .select(`
                id, joined_at, group_id,
                groups!group_members_group_id_fkey (title, admin:profiles!groups_admin_id_fkey(full_name, avatar_url))
            `)
            .eq('user_id', userId)
            .eq('status', 'approved')
            .gte('joined_at', weekAgo.toISOString());

        if (joinedGroups) {
            joinedGroups.forEach((jg: any) => {
                notifications.push({
                    id: `joined_${jg.id}`,
                    type: 'group_joined',
                    groupId: jg.group_id,
                    groupName: jg.groups?.title || 'Unknown',
                    userId: userId,
                    userName: jg.groups?.admin?.full_name || 'Admin',
                    userAvatar: jg.groups?.admin?.avatar_url,
                    createdAt: jg.joined_at,
                    isActionable: false,
                });
            });
        }

        // 4. Friend Requests received (Actionable)
        const { data: friendRequests } = await supabase
            .from('friendships')
            .select(`
                id, created_at, requester_id,
                requester:profiles!friendships_requester_id_fkey (full_name, avatar_url)
            `)
            .eq('receiver_id', userId)
            .eq('status', 'pending');

        if (friendRequests) {
            friendRequests.forEach((fr: any) => {
                notifications.push({
                    id: fr.id,
                    type: 'friend_request',
                    userId: fr.requester_id,
                    userName: fr.requester?.full_name || 'User',
                    userAvatar: fr.requester?.avatar_url,
                    createdAt: fr.created_at,
                    isActionable: true,
                });
            });
        }

        // 5. Friend Request Accepted (Informational - last 7 days)
        // Notify ME if someone accepted MY request
        const { data: acceptedFriends } = await supabase
            .from('friendships')
            .select(`
                id, updated_at, receiver_id,
                receiver:profiles!friendships_receiver_id_fkey (full_name, avatar_url)
            `)
            .eq('requester_id', userId)
            .eq('status', 'accepted')
            .gte('updated_at', weekAgo.toISOString());

        if (acceptedFriends) {
            acceptedFriends.forEach((af: any) => {
                notifications.push({
                    id: `friend_accepted_${af.id}`,
                    type: 'friend_request_accepted',
                    userId: af.receiver_id,
                    userName: af.receiver?.full_name || 'User',
                    userAvatar: af.receiver?.avatar_url,
                    createdAt: af.updated_at,
                    isActionable: false,
                });
            });
        }

        // ===== CONTRIBUTION NOTIFICATIONS =====

        // 6. User's contributions that were approved/rejected (last 7 days)
        const { data: myContributions } = await supabase
            .from('contributions')
            .select(`
                id, created_at, verified_at, amount, status, group_id,
                groups!contributions_group_id_fkey (title)
            `)
            .eq('user_id', userId)
            .in('status', ['approved', 'rejected'])
            .gte('verified_at', weekAgo.toISOString());

        if (myContributions) {
            myContributions.forEach((c: any) => {
                notifications.push({
                    id: `contrib_${c.id}`,
                    type: c.status === 'approved' ? 'contribution_approved' : 'contribution_rejected',
                    groupId: c.group_id,
                    groupName: c.groups?.title || 'Unknown',
                    userId: userId,
                    userName: 'Admin',
                    amount: Number(c.amount),
                    createdAt: c.verified_at || c.created_at,
                    isActionable: false,
                });
            });
        }

        // 7. Withdrawals completed for user (last 7 days)
        const { data: completedWithdrawals } = await supabase
            .from('withdrawals')
            .select(`
                id, confirmed_at, amount, group_id,
                groups!withdrawals_group_id_fkey (title)
            `)
            .eq('recipient_id', userId)
            .eq('status', 'confirmed')
            .gte('confirmed_at', weekAgo.toISOString());

        if (completedWithdrawals) {
            completedWithdrawals.forEach((w: any) => {
                notifications.push({
                    id: `withdrawal_${w.id}`,
                    type: 'withdrawal_completed',
                    groupId: w.group_id,
                    groupName: w.groups?.title || 'Unknown',
                    userId: userId,
                    userName: 'Admin',
                    amount: Number(w.amount),
                    createdAt: w.confirmed_at,
                    isActionable: false,
                });
            });
        }

        // Sort by date, descending
        return notifications.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
    },
};
