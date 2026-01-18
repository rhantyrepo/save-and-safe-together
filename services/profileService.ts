import { supabase } from '../lib/supabase';
import type { Database } from '../types/database';

type Profile = Database['public']['Tables']['profiles']['Row'] & { avatar_url?: string };
type ProfileInsert = Database['public']['Tables']['profiles']['Insert'];
type ProfileUpdate = Database['public']['Tables']['profiles']['Update'] & { avatar_url?: string };

// No timeout helpers - let operations complete naturally

export const profileService = {
    // Upload avatar
    async uploadAvatar(userId: string, imageUri: string): Promise<string | null> {
        try {
            const response = await fetch(imageUri);
            const arrayBuffer = await response.arrayBuffer();
            const fileExt = imageUri.split('.').pop()?.toLowerCase() || 'jpg';
            const fileName = `${userId}-${Date.now()}.${fileExt}`;
            const filePath = `${userId}/${fileName}`;

            const { error: uploadError } = await supabase.storage
                .from('profile_avatars')
                .upload(filePath, arrayBuffer, {
                    contentType: `image/${fileExt === 'jpg' ? 'jpeg' : fileExt}`,
                    upsert: true
                });

            if (uploadError) {
                console.error('Error uploading avatar:', uploadError);
                return null;
            }

            const { data: { publicUrl } } = supabase.storage
                .from('profile_avatars')
                .getPublicUrl(filePath);

            // Update profile with new avatar URL
            await this.updateProfile(userId, { avatar_url: publicUrl });

            return publicUrl;
        } catch (error) {
            console.error('Error processing avatar upload:', error);
            return null;
        }
    },

    // Get current user's profile
    async getCurrentProfile(): Promise<Profile | null> {
        const { data: { user } } = await supabase.auth.getUser();
        if (!user) return null;

        const { data, error } = await supabase
            .from('profiles')
            .select('*')
            .eq('id', user.id)
            .single();

        if (error) {
            console.error('Error fetching profile:', error);
            return null;
        }
        return data;
    },

    // Get profile by ID
    async getProfile(userId: string): Promise<Profile | null> {
        const { data, error } = await supabase
            .from('profiles')
            .select('*')
            .eq('id', userId)
            .single();

        if (error) {
            console.error('Error fetching profile:', error);
            return null;
        }
        return data;
    },

    // Update profile
    async updateProfile(userId: string, updates: ProfileUpdate): Promise<boolean> {
        const { error } = await supabase
            .from('profiles')
            .update(updates)
            .eq('id', userId);

        if (error) {
            console.error('Error updating profile:', error);
            return false;
        }
        return true;
    },

    // Check if username is available
    async checkUsernameAvailability(username: string, excludeUserId?: string): Promise<boolean> {
        let query = supabase
            .from('profiles')
            .select('id')
            .eq('username', username);

        if (excludeUserId) {
            query = query.neq('id', excludeUserId);
        }

        const { data, error } = await query;

        if (error) {
            console.error('Error checking username:', error);
            // Default to true (available) on error to not block user, but could also return false
            return true;
        }

        return data.length === 0;
    },

    // Get payment methods
    async getPaymentMethods(userId: string) {
        const { data, error } = await supabase
            .from('payment_methods')
            .select('*')
            .eq('user_id', userId)
            .eq('is_active', true)
            .order('created_at', { ascending: false });

        if (error) {
            console.error('Error fetching payment methods:', error);
            return [];
        }
        return data;
    },

    async addPaymentMethod(userId: string, paymentMethod: {
        provider: string;
        account_number: string;
        account_name?: string;
        type?: string;
    }): Promise<boolean> {
        const { error } = await supabase
            .from('payment_methods')
            .insert({
                user_id: userId,
                ...paymentMethod,
            });

        if (error) {
            console.error('Error adding payment method:', error);
            return false;
        }
        return true;
    },

    // Update payment method
    async updatePaymentMethod(methodId: string, updates: {
        provider?: string;
        account_number?: string;
        account_name?: string;
        type?: string;
    }): Promise<boolean> {
        const { error } = await supabase
            .from('payment_methods')
            .update(updates)
            .eq('id', methodId);

        if (error) {
            console.error('Error updating payment method:', error);
            return false;
        }
        return true;
    },

    // Delete payment method (soft delete)
    async deletePaymentMethod(methodId: string): Promise<boolean> {
        const { error } = await supabase
            .from('payment_methods')
            .update({ is_active: false })
            .eq('id', methodId);

        if (error) {
            console.error('Error deleting payment method:', error);
            return false;
        }
        return true;
    },

    // --- Social / Friends Features ---

    // Search users by name or username
    async searchUsers(query: string, currentUserId: string) {
        if (!query || query.length < 2) return [];

        const { data, error } = await supabase
            .from('profiles')
            .select('*')
            .or(`full_name.ilike.%${query}%,username.ilike.%${query}%`)
            .neq('id', currentUserId)
            .limit(20);

        if (error) {
            console.error('Error searching users:', error);
            return [];
        }
        return data;
    },

    // Get my friendships (accepted)
    async getFriends(userId: string) {
        // Optimize: Use a single query with joins to fetch profile data in one round trip
        const { data: friendships, error } = await supabase
            .from('friendships')
            .select(`
                *,
                requester:profiles!requester_id(*),
                receiver:profiles!receiver_id(*)
            `)
            .or(`requester_id.eq.${userId},receiver_id.eq.${userId}`)
            .eq('status', 'accepted');

        if (error) {
            console.error('Error fetching friendships:', error);
            return [];
        }

        if (!friendships || friendships.length === 0) return [];

        // Map to expected structure
        return friendships.map(f => {
            const isRequester = f.requester_id === userId;
            // If I am requester, my friend is the receiver
            const friendProfile = isRequester ? f.receiver : f.requester;

            if (!friendProfile) return null;

            // Flatten structure to match what UI expects
            // The UI expects { friendship_id, ...profile_fields }
            return {
                friendship_id: f.id,
                ...friendProfile, // This contains id, full_name, username, etc.
            };
        }).filter(item => item !== null) as any[];
    },


    // Get friend requests (pending, where I am receiver)
    async getFriendRequests(userId: string) {
        const { data, error } = await supabase
            .from('friendships')
            .select(`
                *,
                requester:profiles!requester_id(*)
            `)
            .eq('receiver_id', userId)
            .eq('status', 'pending');

        if (error) {
            console.error('Error fetching friend requests:', error);
            return [];
        }

        return data.map(f => ({
            friendship_id: f.id,
            ...f.requester
        }));
    },

    // Send friend request
    async sendFriendRequest(fromUserId: string, toUserId: string): Promise<'ok' | 'exists' | 'error'> {
        // Check if exists first (to avoid constraint error, or handle via catch)
        // simpler to just try insert
        const { error } = await supabase
            .from('friendships')
            .insert({
                requester_id: fromUserId,
                receiver_id: toUserId,
                status: 'pending'
            });

        if (error) {
            if (error.code === '23505') return 'exists'; // Unique violation
            console.error('Error sending friend request:', error);
            return 'error';
        }
        return 'ok';
    },

    // Check friendship status between two users
    async checkFriendshipStatus(userId1: string, userId2: string) {
        const { data, error } = await supabase
            .from('friendships')
            .select('*')
            .or(`and(requester_id.eq.${userId1},receiver_id.eq.${userId2}),and(requester_id.eq.${userId2},receiver_id.eq.${userId1})`)
            .single();

        if (error && error.code !== 'PGRST116') {
            console.error('Error checking friendship:', error);
            return null;
        }
        return data; // returns the friendship row or null
    },

    // Get ALL friendships for a user (for bulk checking)
    async getAllFriendships(userId: string) {
        const { data, error } = await supabase
            .from('friendships')
            .select('*')
            .or(`requester_id.eq.${userId},receiver_id.eq.${userId}`);

        if (error) {
            console.error('Error fetching all friendships:', error);
            return [];
        }
        return data;
    },

    // Respond to friend request
    async respondToFriendRequest(friendshipId: string, action: 'accepted' | 'rejected'): Promise<boolean> {
        if (action === 'rejected') {
            const { error } = await supabase
                .from('friendships')
                .delete()
                .eq('id', friendshipId);

            if (error) {
                console.error('Error rejecting friend request:', error);
                return false;
            }
            return true;
        }

        const { error } = await supabase
            .from('friendships')
            .update({ status: 'accepted' })
            .eq('id', friendshipId);

        if (error) {
            console.error('Error accepting friend request:', error);
            return false;
        }
        return true;
    },

    // Cancel sent friend request
    async cancelFriendRequest(requesterId: string, receiverId: string): Promise<boolean> {
        const { error } = await supabase
            .from('friendships')
            .delete()
            .match({ requester_id: requesterId, receiver_id: receiverId, status: 'pending' });

        if (error) {
            console.error('Error cancelling friend request:', error);
            return false;
        }
        return true;
    },

    // Remove friend (delete friendship)
    async removeFriend(friendshipId: string): Promise<boolean> {
        const { error } = await supabase
            .from('friendships')
            .delete()
            .eq('id', friendshipId);

        if (error) {
            console.error('Error removing friend:', error);
            return false;
        }
        return true;
    },

    // Delete current user account permanenty
    async deleteAccount(): Promise<{ success: boolean; error?: string }> {
        console.log('profileService.deleteAccount: Calling RPC delete_own_account');
        const { error } = await supabase.rpc('delete_own_account');

        if (error) {
            console.error('profileService.deleteAccount: RPC Error:', error);
            return { success: false, error: error.message };
        }

        // Final verification: Try to get the user. If they are deleted, this should return null or error.
        const { data: { user }, error: userError } = await supabase.auth.getUser();
        console.log('profileService.deleteAccount: Post-RPC User Check:', { user, userError });

        if (user) {
            // User still exists! This means the deletion failed without an error.
            return { success: false, error: 'Akun masih terdeteksi di server. Mohon periksa koneksi atau coba lagi.' };
        }

        return { success: true };
    }
};
