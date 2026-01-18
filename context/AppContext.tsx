import React, { createContext, useContext, useState, useEffect, useRef, ReactNode } from 'react';
import { AppState, AppStateStatus } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { User } from '../types';
import { supabase } from '../lib/supabase';
import { authService } from '../services/authService';
import { profileService } from '../services/profileService';
import { groupService } from '../services/groupService';
import type { Session } from '@supabase/supabase-js';

interface AppContextType {
    session: Session | null;
    user: User | null;
    loading: boolean;
    isModalActive: boolean;
    groups: any[];
    transactions: any[];
    friendRequestCount: number;
    loadGroups: () => Promise<void>;
    loadTransactions: () => Promise<void>;
    loadFriendRequestCount: () => Promise<void>;
    getAdminPendingTransactions: () => any[];
    refreshProfile: (userId?: string) => Promise<void>;
    setModalActive: (active: boolean) => void;
    signOut: () => Promise<void>;
}

const AppContext = createContext<AppContextType | undefined>(undefined);

export const AppProvider = ({ children }: { children: ReactNode }) => {
    const [session, setSession] = useState<Session | null>(null);
    const [user, setUser] = useState<User | null>(null);
    const [loading, setLoading] = useState(true);
    const [isModalActive, setModalActive] = useState(false);
    const [groups, setGroups] = useState<any[]>([]);
    const [transactions, setTransactions] = useState<any[]>([]);
    const [friendRequestCount, setFriendRequestCount] = useState(0);
    const appState = useRef(AppState.currentState);
    const refreshIntervalRef = useRef<NodeJS.Timeout | null>(null);

    // Refresh session function - can be called from multiple places
    const refreshSession = async () => {
        try {
            // Add timeout to HTTP call
            const sessionPromise = supabase.auth.getSession();
            const timeoutPromise = new Promise<{ data: any; error: any }>((resolve) =>
                setTimeout(() => resolve({ data: { session: null }, error: { message: 'Timeout' } }), 5000)
            );

            const { data: { session: currentSession }, error } = await Promise.race([sessionPromise, timeoutPromise]) as any;

            // If timeout or error, don't clear session - trust the WebSocket listener
            if (error) {
                if (error.message === 'Timeout') {
                    console.warn('getSession timed out - keeping existing session');
                    return session !== null; // Return true if we have a session
                }
                console.error('Error getting session:', error);
                return false;
            }

            if (!currentSession) {
                console.log('No session found');
                setSession(null);
                setUser(null);
                return false;
            }

            // Check if token is about to expire (within 5 minutes)
            const expiresAt = currentSession.expires_at;
            const now = Math.floor(Date.now() / 1000);
            const timeUntilExpiry = expiresAt ? expiresAt - now : 0;

            if (timeUntilExpiry < 300) { // Less than 5 minutes until expiry
                console.log('Token expiring soon, refreshing...');
                const { data: { session: refreshedSession }, error: refreshError } = await supabase.auth.refreshSession();

                if (refreshError || !refreshedSession) {
                    console.error('Failed to refresh session:', refreshError);
                    // Don't clear session yet - let the auth state change handler do it
                    return false;
                }

                setSession(refreshedSession);
                return true;
            }

            // Session is still valid
            setSession(currentSession);
            return true;
        } catch (error) {
            console.error('Error in refreshSession:', error);
            return false;
        }
    };

    // Handle app state changes - refresh session when coming back to foreground
    useEffect(() => {
        const handleAppStateChange = async (nextAppState: AppStateStatus) => {
            if (appState.current.match(/inactive|background/) && nextAppState === 'active') {
                // App has come to foreground - refresh session
                console.log('App came to foreground, checking session...');
                await refreshSession();
                if (user) loadFriendRequestCount(); // Check for new requests on resume
            }
            appState.current = nextAppState;
        };

        const subscription = AppState.addEventListener('change', handleAppStateChange);

        return () => {
            subscription?.remove();
        };
    }, [user]); // Add user dependency for loadFriendRequestCount

    // Periodic session refresh every 5 minutes while app is active
    useEffect(() => {
        // Clear any existing interval
        if (refreshIntervalRef.current) {
            clearInterval(refreshIntervalRef.current);
        }

        // Set up periodic refresh - check every 5 minutes
        refreshIntervalRef.current = setInterval(async () => {
            if (session && appState.current === 'active') {
                console.log('Periodic session check...');
                await refreshSession();
                loadFriendRequestCount(); // Also check for requests periodically
            }
        }, 5 * 60 * 1000); // 5 minutes

        return () => {
            if (refreshIntervalRef.current) {
                clearInterval(refreshIntervalRef.current);
            }
        };
    }, [session]);

    useEffect(() => {
        // Don't call getSession() - it times out
        // The onAuthStateChange listener will fire INITIAL_SESSION immediately
        // and then SIGNED_IN if user is logged in (via WebSocket, which works)
        setLoading(true);

        // Listen for auth changes (uses WebSocket, not HTTP)
        const { data: { subscription } } = supabase.auth.onAuthStateChange(
            async (event, newSession) => {
                console.log('Auth state change:', event);

                // Handle TOKEN_REFRESHED failure or SIGNED_OUT with stale tokens
                if (event === 'SIGNED_OUT' && !newSession) {
                    // Clear any stale auth-related data from AsyncStorage
                    try {
                        await AsyncStorage.removeItem('cached_user_profile');
                    } catch (e) {
                        // Ignore cleanup errors
                    }
                }

                setSession(newSession);
                if (newSession) {
                    await loadUserProfile(newSession.user.id, newSession.user.email);
                } else {
                    setUser(null);
                    setLoading(false);
                }
            }
        );

        return () => {
            subscription.unsubscribe();
        };
    }, []);

    const loadUserProfile = async (userId: string, email?: string) => {
        const authEmail = email || session?.user?.email || '';

        try {
            // FIRST: Try to load from local cache (saved during signup)
            const cachedProfileJson = await AsyncStorage.getItem('cached_user_profile');
            if (cachedProfileJson) {
                const cachedProfile = JSON.parse(cachedProfileJson);
                console.log('[AppContext] Loaded profile from local cache:', cachedProfile.full_name);
                setUser({
                    id: cachedProfile.id,
                    name: cachedProfile.full_name || 'User',
                    username: cachedProfile.username || '',
                    email: authEmail,
                    age: calculateAge(cachedProfile.date_of_birth || '2000-01-01'),
                    gender: (cachedProfile.gender as 'Laki-laki' | 'Perempuan' | 'Lainnya') || 'Laki-laki',
                    avatar: `https://ui-avatars.com/api/?name=${encodeURIComponent(cachedProfile.full_name || 'User')}&background=C084FC&color=fff`,
                });
                setLoading(false);

                // Try to fetch from Supabase in background (non-blocking)
                profileService.getCurrentProfile().then(profile => {
                    if (profile) {
                        console.log('[AppContext] Background refresh succeeded');
                        setUser({
                            id: profile.id,
                            name: profile.full_name || 'User',
                            username: profile.username || '',
                            email: authEmail || profile.email || '',
                            age: calculateAge(profile.date_of_birth),
                            gender: (profile.gender as 'Laki-laki' | 'Perempuan' | 'Lainnya') || 'Laki-laki',
                            avatar_url: profile.avatar_url,
                            avatar: profile.avatar_url || `https://ui-avatars.com/api/?name=${encodeURIComponent(profile.full_name || 'User')}&background=C084FC&color=fff`,
                        });
                    }
                }).catch(() => { });

                return;
            }

            // SECOND: No cache - try Supabase with 5-second timeout
            const profilePromise = profileService.getCurrentProfile();
            const timeoutPromise = new Promise<null>((resolve) => setTimeout(() => resolve(null), 5000));

            const profile = await Promise.race([profilePromise, timeoutPromise]);

            if (profile) {
                console.log('[AppContext] Loaded profile from Supabase');
                setUser({
                    id: profile.id,
                    name: profile.full_name || 'User',
                    username: profile.username || '',
                    email: authEmail || profile.email || '',
                    age: calculateAge(profile.date_of_birth),
                    gender: (profile.gender as 'Laki-laki' | 'Perempuan' | 'Lainnya') || 'Laki-laki',
                    avatar_url: profile.avatar_url,
                    avatar: profile.avatar_url || `https://ui-avatars.com/api/?name=${encodeURIComponent(profile.full_name || 'User')}&background=C084FC&color=fff`,
                });
            } else {
                console.log('[AppContext] No profile found, using fallback');
                setUser({
                    id: userId,
                    name: 'User',
                    email: authEmail,
                    age: 0,
                    gender: 'Laki-laki',
                    avatar: `https://ui-avatars.com/api/?name=User&background=C084FC&color=fff`,
                });
            }
        } catch (error) {
            console.error('[AppContext] Error loading profile:', error);
            setUser({
                id: userId,
                name: 'User',
                email: authEmail,
                age: 0,
                gender: 'Laki-laki',
                avatar: `https://ui-avatars.com/api/?name=User&background=C084FC&color=fff`,
            });
        } finally {
            setLoading(false);
        }
    };

    const calculateAge = (dob: string): number => {
        const birthDate = new Date(dob);
        const today = new Date();
        let age = today.getFullYear() - birthDate.getFullYear();
        const monthDiff = today.getMonth() - birthDate.getMonth();
        if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birthDate.getDate())) {
            age--;
        }
        return age;
    };

    const loadGroups = async () => {
        if (!user) {
            setGroups([]);
            return;
        }

        try {
            const userGroups = await groupService.getUserGroups(user.id);
            setGroups(userGroups || []);
        } catch (error) {
            console.error('Error loading groups:', error);
            setGroups([]);
        }
    };

    const loadFriendRequestCount = async () => {
        if (!user) {
            setFriendRequestCount(0);
            return;
        }
        try {
            const requests = await profileService.getFriendRequests(user.id);
            setFriendRequestCount(requests.length);
        } catch (error) {
            console.error('Error loading friend requests:', error);
        }
    };

    // Load data when user changes
    useEffect(() => {
        if (user) {
            loadGroups();
            loadTransactions();
            loadFriendRequestCount();
        } else {
            setGroups([]);
            setTransactions([]);
            setFriendRequestCount(0);
        }
    }, [user]);

    const loadTransactions = async () => {
        if (!user) return;
        try {
            const { data, error } = await supabase
                .from('contributions')
                .select('*, profiles:user_id(full_name), groups:group_id(title)')
                .order('created_at', { ascending: false });

            if (error) throw error;

            // Map to the format notification.tsx expects
            const formatted = data.map(t => ({
                id: t.id,
                amount: t.amount,
                status: t.status,
                groupId: t.group_id,
                groupName: t.groups?.title || 'Group',
                userId: t.user_id,
                userName: t.profiles?.full_name || 'User',
                userAvatar: `https://ui-avatars.com/api/?name=${encodeURIComponent(t.profiles?.full_name || 'User')}&background=C084FC&color=fff`,
                createdAt: t.created_at
            }));

            setTransactions(formatted);
        } catch (error) {
            console.error('Error loading transactions:', error);
        }
    };

    const getAdminPendingTransactions = () => {
        if (!user) return [];
        // Only get pending transactions for groups where user is admin
        return transactions.filter(t =>
            t.status === 'pending' &&
            groups.some(g => g.id === t.groupId && g.admin_id === user.id)
        );
    };

    const signOut = async () => {
        await authService.signOut();
        setUser(null);
        setSession(null);
        setGroups([]);
    };

    return (
        <AppContext.Provider
            value={{
                session,
                user,
                loading,
                isModalActive,
                groups,
                transactions,
                friendRequestCount,
                loadGroups,
                loadTransactions,
                loadFriendRequestCount,
                getAdminPendingTransactions,
                refreshProfile: (userId?: string) => loadUserProfile(userId || session?.user?.id || ''),
                setModalActive,
                signOut,
            }}
        >
            {children}
        </AppContext.Provider>
    );
};

export const useApp = () => {
    const context = useContext(AppContext);
    if (!context) {
        throw new Error('useApp must be used within AppProvider');
    }
    return context;
};
