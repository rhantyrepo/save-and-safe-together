import { supabase } from '../lib/supabase';

/**
 * Authentication Service - Clean implementation
 * No artificial timeouts. Let Supabase operations complete naturally.
 */
export const authService = {
    // Send OTP to email for signup
    async sendOTP(email: string): Promise<{ success: boolean; error?: string }> {
        const { error } = await supabase.auth.signInWithOtp({
            email,
            options: { shouldCreateUser: true },
        });

        if (error) {
            console.error('sendOTP error:', error.message);
            return { success: false, error: error.message };
        }
        return { success: true };
    },

    // Verify OTP - returns user on success
    async verifyOTP(email: string, token: string): Promise<{
        success: boolean;
        error?: string;
        userId?: string;
    }> {
        const { data, error } = await supabase.auth.verifyOtp({
            email,
            token,
            type: 'email',
        });

        if (error) {
            console.error('verifyOTP error:', error.message);
            return { success: false, error: error.message };
        }

        return {
            success: true,
            userId: data.user?.id
        };
    },

    // Set password for logged-in user
    async setPassword(password: string): Promise<{ success: boolean; error?: string }> {
        const { error } = await supabase.auth.updateUser({ password });

        if (error) {
            console.error('setPassword error:', error.message);
            return { success: false, error: error.message };
        }
        return { success: true };
    },

    // Sign in with email/password
    async signIn(email: string, password: string): Promise<{ success: boolean; error?: string }> {
        const { error } = await supabase.auth.signInWithPassword({ email, password });

        if (error) {
            console.error('signIn error:', error.message);
            return { success: false, error: error.message };
        }
        return { success: true };
    },

    // Alias for signIn (compatibility)
    async signInWithPassword(email: string, password: string): Promise<{ success: boolean; error?: string }> {
        return this.signIn(email, password);
    },

    // Sign out
    async signOut(): Promise<void> {
        await supabase.auth.signOut();
    },

    // Send OTP for password recovery
    async sendRecoveryOTP(email: string): Promise<{ success: boolean; error?: string }> {
        const { error } = await supabase.auth.signInWithOtp({
            email,
            options: { shouldCreateUser: false },
        });

        if (error) {
            console.error('sendRecoveryOTP error:', error.message);
            return { success: false, error: error.message };
        }
        return { success: true };
    },

    // Verify recovery OTP
    async verifyRecoveryOTP(email: string, token: string): Promise<{ success: boolean; error?: string }> {
        const { error } = await supabase.auth.verifyOtp({
            email,
            token,
            type: 'email',
        });

        if (error) {
            console.error('verifyRecoveryOTP error:', error.message);
            return { success: false, error: error.message };
        }
        return { success: true };
    },

    // Update password (alias for setPassword)
    async updatePassword(password: string): Promise<{ success: boolean; error?: string }> {
        return this.setPassword(password);
    },

    // Get current session
    async getSession() {
        const { data: { session } } = await supabase.auth.getSession();
        return session;
    },

    // Get current user
    async getCurrentUser() {
        const { data: { user } } = await supabase.auth.getUser();
        return user;
    },
};
