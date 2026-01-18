import { supabase } from '../lib/supabase';

export interface ActivityItem {
    id: string;
    type: 'contribution' | 'withdrawal' | 'join' | 'group_created';
    groupId: string;
    groupName: string;
    userId: string;
    userName: string;
    amount?: number;
    status: string;
    createdAt: string;
}

export const activityService = {
    /**
     * Fetches all activities across all groups for a given user.
     * Aggregates contributions and withdrawals.
     */
    async getUserActivities(userId: string): Promise<ActivityItem[]> {
        const activities: ActivityItem[] = [];

        // 1. Fetch contributions
        const { data: contributions, error: contribError } = await supabase
            .from('contributions')
            .select(`
                id, amount, status, created_at, user_id,
                groups!contributions_group_id_fkey (id, title),
                profiles!contributions_user_id_fkey (full_name)
            `)
            .eq('user_id', userId)
            .order('created_at', { ascending: false });

        if (!contribError && contributions) {
            contributions.forEach((c: any) => {
                activities.push({
                    id: c.id,
                    type: 'contribution',
                    groupId: c.groups?.id || '',
                    groupName: c.groups?.title || 'Unknown Group',
                    userId: c.user_id,
                    userName: c.profiles?.full_name || 'User',
                    amount: Number(c.amount),
                    status: c.status,
                    createdAt: c.created_at,
                });
            });
        }

        // 2. Fetch withdrawals
        const { data: withdrawals, error: withdrawError } = await supabase
            .from('withdrawals')
            .select(`
                id, amount, status, created_at, recipient_id,
                groups!withdrawals_group_id_fkey (id, title),
                recipient:profiles!recipient_id (full_name)
            `)
            .eq('recipient_id', userId)
            .order('created_at', { ascending: false });

        if (!withdrawError && withdrawals) {
            withdrawals.forEach((w: any) => {
                activities.push({
                    id: w.id,
                    type: 'withdrawal',
                    groupId: w.groups?.id || '',
                    groupName: w.groups?.title || 'Unknown Group',
                    userId: w.recipient_id,
                    userName: w.recipient?.full_name || 'User',
                    amount: Number(w.amount),
                    status: w.status,
                    createdAt: w.created_at,
                });
            });
        }

        // 3. Fetch group memberships (join events)
        const { data: memberships, error: memberError } = await supabase
            .from('group_members')
            .select(`
                id, joined_at, user_id, status,
                groups!group_members_group_id_fkey (id, title),
                profiles!group_members_user_id_fkey (full_name)
            `)
            .eq('user_id', userId)
            .eq('status', 'approved')
            .order('joined_at', { ascending: false });

        if (!memberError && memberships) {
            memberships.forEach((m: any) => {
                activities.push({
                    id: m.id,
                    type: 'join',
                    groupId: m.groups?.id || '',
                    groupName: m.groups?.title || 'Unknown Group',
                    userId: m.user_id,
                    userName: m.profiles?.full_name || 'User',
                    status: 'approved',
                    createdAt: m.joined_at,
                });
            });
        }

        // Sort all activities by date, descending
        return activities.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
    },
};
