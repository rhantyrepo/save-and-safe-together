import { supabase } from '../lib/supabase';
import type { Database } from '../types/database';

type Group = Database['public']['Tables']['groups']['Row'];
type GroupInsert = Database['public']['Tables']['groups']['Insert'];
type GroupMember = Database['public']['Tables']['group_members']['Row'];

export const groupService = {
    // Get user's groups
    async getUserGroups(userId: string) {
        // First get the groups the user is in
        const { data: memberData, error: memberError } = await supabase
            .from('group_members')
            .select('group_id, role, joined_at')
            .eq('user_id', userId)
            .eq('status', 'approved')
            .order('joined_at', { ascending: false });

        if (memberError || !memberData) {
            console.error('Error fetching user groups:', memberError);
            return [];
        }

        const groupIds = memberData.map(m => m.group_id);

        if (groupIds.length === 0) return [];

        // Fetch groups details
        const { data: groupsData, error: groupsError } = await supabase
            .from('groups')
            .select('*')
            .in('id', groupIds);

        if (groupsError) {
            console.error('Error fetching groups details:', groupsError);
            return [];
        }

        // Enhance with extra data
        const enhancedGroups = await Promise.all(groupsData.map(async (group) => {
            // Member count (only approved members)
            const { count } = await supabase
                .from('group_members')
                .select('*', { count: 'exact', head: true })
                .eq('group_id', group.id)
                .eq('status', 'approved');

            // First media (thumbnail)
            const { data: mediaData } = await supabase
                .from('group_media')
                .select('media_url')
                .eq('group_id', group.id)
                .order('created_at', { ascending: false })
                .limit(1);

            const memberInfo = memberData.find(m => m.group_id === group.id);

            return {
                ...group,
                isAdmin: memberInfo?.role === 'admin',
                memberCount: count || 0,
                thumbnail: (mediaData && mediaData.length > 0) ? mediaData[0].media_url : null,
                joined_at: memberInfo?.joined_at
            };
        }));

        // Sort by joined_at to match original order
        return enhancedGroups.sort((a, b) =>
            new Date(b.joined_at!).getTime() - new Date(a.joined_at!).getTime()
        );
    },

    // Update group
    async updateGroup(groupId: string, updates: Database['public']['Tables']['groups']['Update']) {
        const { data, error } = await supabase
            .from('groups')
            .update(updates)
            .eq('id', groupId)
            .select()
            .single();

        if (error) {
            console.error('Error updating group:', error);
            return null;
        }
        return data;
    },

    // Get group by ID
    async getGroup(groupId: string) {
        const { data, error } = await supabase
            .from('groups')
            .select(`
                *,
                group_members (
                    *,
                    profiles!user_id (*)
                )
            `)
            .eq('id', groupId)
            .single();

        if (error) {
            console.error('Error fetching group:', error);
            return null;
        }
        return data;
    },

    // Get public group info (for non-members scanning QR)
    async getGroupPublic(groupId: string) {
        const { data, error } = await supabase
            .from('groups')
            .select('id, title, caption, target_amount, current_amount, deadline, status, admin_id')
            .eq('id', groupId)
            .single();

        if (error) {
            console.error('Error fetching public group:', error);
            return null;
        }
        return data;
    },

    // Create group
    async createGroup(adminId: string, groupData: Omit<GroupInsert, 'id' | 'admin_id'>) {
        console.log('supabase-groupService: createGroup called with', { adminId, groupData });
        const { data, error } = await supabase
            .from('groups')
            .insert({
                admin_id: adminId,
                ...groupData,
            })
            .select()
            .single();

        if (error) {
            console.error('Error creating group - full details:', {
                message: error.message,
                details: error.details,
                hint: error.hint,
                code: error.code
            });
            return null;
        }
        return data;
    },

    // Add group member
    async addGroupMember(groupId: string, userId: string, role: 'admin' | 'member' = 'member') {
        const { data, error } = await supabase
            .from('group_members')
            .insert({
                group_id: groupId,
                user_id: userId,
                role: role,
            })
            .select()
            .single();

        if (error) {
            console.error('Error adding group member:', error);
            return null;
        }
        return data;
    },

    // Add group media
    async addGroupMedia(groupId: string, userId: string, mediaUrl: string, mediaType: string = 'image') {
        const { data, error } = await supabase
            .from('group_media')
            .insert({
                group_id: groupId,
                uploaded_by: userId,
                media_url: mediaUrl,
                media_type: mediaType,
            })
            .select()
            .single();

        if (error) {
            console.error('Error adding group media:', error);
            return null;
        }
        // Return the id for tracking
        return data?.id || null;
    },

    // Delete group media
    async deleteGroupMedia(mediaId: string): Promise<boolean> {
        const { error } = await supabase
            .from('group_media')
            .delete()
            .eq('id', mediaId);

        if (error) {
            console.error('Error deleting group media:', error);
            return false;
        }
        return true;
    },

    // Get group members
    async getGroupMembers(groupId: string) {
        const { data, error } = await supabase
            .from('group_members')
            .select(`
                *,
                profiles!user_id (*)
            `)
            .eq('group_id', groupId);

        if (error) {
            console.error('Error fetching group members:', error);
            return [];
        }
        return data;
    },

    // Get group media
    async getGroupMedia(groupId: string) {
        const { data, error } = await supabase
            .from('group_media')
            .select('*')
            .eq('group_id', groupId)
            .order('created_at', { ascending: false });

        if (error) {
            console.error('Error fetching group media:', error);
            return [];
        }
        return data;
    },

    // Calculate verified contribution total for a group
    async getVerifiedTotal(groupId: string): Promise<number> {
        const { data, error } = await supabase
            .from('contributions')
            .select('amount')
            .eq('group_id', groupId)
            .eq('status', 'approved');

        if (error) {
            console.error('Error calculating verified total:', error);
            return 0;
        }

        return data.reduce((sum, c) => sum + Number(c.amount), 0);
    },

    // Check if group is eligible for withdrawal
    async canWithdraw(groupId: string, targetAmount: number): Promise<{ canWithdraw: boolean; verifiedTotal: number; reason?: string }> {
        const verifiedTotal = await this.getVerifiedTotal(groupId);

        if (verifiedTotal <= 0) {
            return {
                canWithdraw: false,
                verifiedTotal,
                reason: 'no_funds'
            };
        }

        if (verifiedTotal < targetAmount) {
            return {
                canWithdraw: false,
                verifiedTotal,
                reason: 'target_not_reached'
            };
        }

        return {
            canWithdraw: true,
            verifiedTotal
        };
    },

    // --- Group Requests / Joining ---

    // Request to join or invite to a group
    async requestJoinGroup(groupId: string, userId: string, status: 'pending' | 'invited' = 'pending'): Promise<boolean> {
        const { error } = await supabase
            .from('group_members')
            .insert({
                group_id: groupId,
                user_id: userId,
                role: 'member',
                status: status
            });

        if (error) {
            // Duplicate key violation (already member or requested)
            if (error.code === '23505') {
                console.log('User already a member or pending:', userId);
                return false;
            }
            console.error('Error requesting to join group:', error);
            return false;
        }
        return true;
    },

    // Get pending requests and invitations for the user
    async getGroupActions(userId: string) {
        // 1. Get join requests for groups I administer
        const { data: myGroups, error: groupError } = await supabase
            .from('groups')
            .select('id, title')
            .eq('admin_id', userId);

        let adminRequests: any[] = [];
        if (!groupError && myGroups && myGroups.length > 0) {
            const groupIds = myGroups.map(g => g.id);
            const { data: requests, error: reqError } = await supabase
                .from('group_members')
                .select(`
                    *,
                    user:profiles!user_id(*)
                `)
                .in('group_id', groupIds)
                .eq('status', 'pending');

            if (!reqError && requests) {
                adminRequests = requests.map(req => ({
                    ...req,
                    type: 'admin_request', // User wanting to join
                    groupTitle: myGroups.find(g => g.id === req.group_id)?.title
                }));
            }
        }

        // 2. Get invitations where I am the invited member
        const { data: invitations, error: invError } = await supabase
            .from('group_members')
            .select(`
            *,
            group:groups!group_id(
                title, 
                admin_id,
                admin:profiles!admin_id(full_name)
            )
        `)
            .eq('user_id', userId)
            .eq('status', 'invited');

        let myInvitations: any[] = [];
        if (!invError && invitations) {
            myInvitations = invitations.map(inv => ({
                ...inv,
                type: 'invitation', // User invited to group
                groupTitle: (inv as any).group?.title,
                adminName: (inv as any).group?.admin?.full_name || 'Admin'
            }));
        }

        return [...adminRequests, ...myInvitations].sort((a, b) =>
            new Date(b.joined_at).getTime() - new Date(a.joined_at).getTime()
        );
    },

    // Respond to group action (request or invitation)
    async respondToGroupRequest(memberId: string, action: 'approved' | 'rejected'): Promise<boolean> {
        if (action === 'rejected') {
            const { error } = await supabase
                .from('group_members')
                .delete()
                .eq('id', memberId);

            return !error;
        } else {
            const { error } = await supabase
                .from('group_members')
                .update({ status: 'approved' })
                .eq('id', memberId);

            return !error;
        }
    },

    // Delete Group (archives data first to preserve history)
    async deleteGroup(groupId: string): Promise<boolean> {
        try {
            // Archive contributions and withdrawals before deletion
            const { error: archiveError } = await supabase.rpc('archive_group_data', {
                p_group_id: groupId
            });

            if (archiveError) {
                console.error('Error archiving group data:', archiveError);
                // Continue with deletion even if archive fails (data might not exist)
            }

            // Delete the group (cascades to members, contributions, etc.)
            const { error } = await supabase
                .from('groups')
                .delete()
                .eq('id', groupId);

            if (error) {
                console.error('Error deleting group:', error);
                return false;
            }
            return true;
        } catch (error) {
            console.error('Error in deleteGroup:', error);
            return false;
        }
    }
};
