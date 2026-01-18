import { supabase } from '../lib/supabase';
import type { Database } from '../types/database';

type Contribution = Database['public']['Tables']['contributions']['Row'];
type ContributionInsert = Database['public']['Tables']['contributions']['Insert'];

export const contributionService = {
    // Get contributions for a group
    async getGroupContributions(groupId: string) {
        const { data, error } = await supabase
            .from('contributions')
            .select(`
                *,
                profiles!contributions_user_id_fkey (*)
            `)
            .eq('group_id', groupId)
            .order('created_at', { ascending: false });

        if (error) {
            console.error('Error fetching contributions:', error);
            return [];
        }
        return data;
    },

    // Get user's contributions (including archived from deleted groups)
    async getUserContributions(userId: string) {
        // Fetch active contributions
        const { data: activeContribs, error: activeError } = await supabase
            .from('contributions')
            .select(`
                *,
                groups (
                    id,
                    title
                ),
                profiles!contributions_user_id_fkey (*)
            `)
            .eq('user_id', userId)
            .order('created_at', { ascending: false });

        if (activeError) {
            console.error('Error fetching user contributions:', activeError);
        }

        // Fetch archived contributions (from deleted groups)
        const { data: archivedContribs, error: archiveError } = await supabase
            .from('contribution_history')
            .select('*')
            .eq('user_id', userId)
            .order('created_at', { ascending: false });

        if (archiveError) {
            console.error('Error fetching archived contributions:', archiveError);
        }

        // Format archived contributions to match active structure
        const formattedArchived = (archivedContribs || []).map((c: any) => ({
            ...c,
            groups: { id: c.group_id, title: c.group_title || 'Grup Dihapus' },
            is_archived: true
        }));

        // Combine and sort by date
        const allContribs = [...(activeContribs || []), ...formattedArchived];
        allContribs.sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());

        return allContribs;
    },

    // Create contribution
    async createContribution(contribution: Omit<ContributionInsert, 'id'>) {
        const { data, error } = await supabase
            .from('contributions')
            .insert(contribution)
            .select()
            .single();

        if (error) {
            console.error('Error creating contribution:', error);
            return null;
        }
        return data;
    },

    // Approve contribution
    async approveContribution(contributionId: string, adminId: string) {
        // First, get the contribution to know the group_id and amount
        const { data: contribution, error: fetchError } = await supabase
            .from('contributions')
            .select('group_id, amount')
            .eq('id', contributionId)
            .single();

        if (fetchError || !contribution) {
            console.error('Error fetching contribution:', fetchError);
            return false;
        }

        // Update contribution status
        const { error: updateError } = await supabase
            .from('contributions')
            .update({
                status: 'approved',
                approved_at: new Date().toISOString(),
                approved_by: adminId,
            })
            .eq('id', contributionId);

        if (updateError) {
            console.error('Error approving contribution:', updateError);
            return false;
        }

        // Update group's current_amount by incrementing with the contribution amount
        const { data: groupData, error: groupFetchError } = await supabase
            .from('groups')
            .select('current_amount')
            .eq('id', contribution.group_id)
            .single();

        if (!groupFetchError && groupData) {
            const newAmount = Number(groupData.current_amount || 0) + Number(contribution.amount);
            await supabase
                .from('groups')
                .update({ current_amount: newAmount })
                .eq('id', contribution.group_id);
        }

        return true;
    },

    // Reject contribution
    async rejectContribution(contributionId: string, notes: string) {
        const { error } = await supabase
            .from('contributions')
            .update({
                status: 'rejected',
                notes,
            })
            .eq('id', contributionId);

        if (error) {
            console.error('Error rejecting contribution:', error);
            return false;
        }
        return true;
    },

    // Create withdrawals (batch)
    async createWithdrawalBatch(withdrawals: Database['public']['Tables']['withdrawals']['Insert'][]) {
        const { data, error } = await supabase
            .from('withdrawals')
            .insert(withdrawals)
            .select();

        if (error) {
            console.error('Error creating withdrawals:', error);
            return null;
        }
        return data;
    },

    // Get withdrawal for user in a group
    async getUserGroupWithdrawal(groupId: string, userId: string) {
        const { data, error } = await supabase
            .from('withdrawals')
            .select('*')
            .eq('group_id', groupId)
            .eq('recipient_id', userId)
            .order('created_at', { ascending: false })
            .limit(1)
            .single();

        if (error) {
            // It's normal to return null if no withdrawal exists yet
            if (error.code !== 'PGRST116') {
                console.error('Error fetching withdrawal:', error);
            }
            return null;
        }
        return data;
    },

    async getGroupWithdrawals(groupId: string) {
        try {
            const { data, error } = await supabase
                .from('withdrawals')
                .select(`
                    *,
                    recipient:profiles!recipient_id(id, full_name, avatar_url)
                `)
                .eq('group_id', groupId)
                .order('created_at', { ascending: false });

            if (error) throw error;
            return data || [];
        } catch (error) {
            console.error('Error fetching group withdrawals:', error);
            return [];
        }
    },

    // Confirm withdrawal receipt
    async confirmWithdrawalReceipt(withdrawalId: string) {
        try {
            // Get the withdrawal to find the group_id
            const { data: withdrawal, error: fetchError } = await supabase
                .from('withdrawals')
                .select('group_id')
                .eq('id', withdrawalId)
                .single();

            if (fetchError || !withdrawal) {
                console.error('Error fetching withdrawal:', fetchError);
                throw fetchError || new Error('Withdrawal not found');
            }

            // Update individual withdrawal status
            const { error: updateError } = await supabase
                .from('withdrawals')
                .update({
                    status: 'completed',
                    completed_at: new Date().toISOString(),
                })
                .eq('id', withdrawalId);

            if (updateError) {
                console.error('Error confirming withdrawal:', updateError);
                throw updateError;
            }

            // Check if ALL withdrawals for this group are now completed
            const { data: remainingPending, error: checkError } = await supabase
                .from('withdrawals')
                .select('id')
                .eq('group_id', withdrawal.group_id)
                .eq('status', 'pending');

            if (!checkError && remainingPending && remainingPending.length === 0) {
                // All are completed! Update group status to 'completed'
                const { error: groupError } = await supabase
                    .from('groups')
                    .update({
                        status: 'completed',
                        completed_at: new Date().toISOString()
                    })
                    .eq('id', withdrawal.group_id);

                if (groupError) {
                    console.warn('Could not update group status (likely RLS), but withdrawal confirmed:', groupError);
                }
            }

            return true;
        } catch (error) {
            console.error('Unexpected error in confirmWithdrawalReceipt:', error);
            throw error;
        }
    },
};
