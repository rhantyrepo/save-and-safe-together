-- =================================================================
-- Save & Safe Together - Complete Supabase Migration
-- =================================================================
-- Purpose: Initial database schema for group saving tracker
-- Platform: Expo (React Native) + Supabase
-- Locale: Indonesia (IDR, Asia/Jakarta)
-- Note: App does NOT handle money - only tracks external transfers
-- =================================================================

-- -----------------------------------------------------------------
-- 1. ENABLE EXTENSIONS
-- -----------------------------------------------------------------
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- -----------------------------------------------------------------
-- 2. CREATE TABLES
-- -----------------------------------------------------------------

-- Profiles table (synced with auth.users)
CREATE TABLE IF NOT EXISTS public.profiles (
    id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
    full_name TEXT NOT NULL,
    date_of_birth DATE NOT NULL,
    gender TEXT CHECK (gender IN ('Laki-laki', 'Perempuan', 'Lainnya')),
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

COMMENT ON TABLE public.profiles IS 'Public user profiles synced from auth.users';

-- Payment methods table
CREATE TABLE IF NOT EXISTS public.payment_methods (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    provider TEXT NOT NULL,
    account_number TEXT NOT NULL,
    account_name TEXT,
    type TEXT CHECK (type IN ('bank', 'ewallet')),
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

COMMENT ON TABLE public.payment_methods IS 'User payment methods for external transfers';

-- Groups table
CREATE TABLE IF NOT EXISTS public.groups (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    admin_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    title TEXT NOT NULL,
    caption TEXT,
    target_amount NUMERIC(15, 2) NOT NULL CHECK (target_amount > 0),
    current_amount NUMERIC(15, 2) DEFAULT 0 CHECK (current_amount >= 0),
    distribution_type TEXT NOT NULL CHECK (distribution_type IN ('Equal', 'Contribution')),
    saving_destination TEXT,
    deadline DATE NOT NULL,
    allow_share BOOLEAN DEFAULT TRUE,
    status TEXT DEFAULT 'active' CHECK (status IN ('active', 'completed', 'cancelled')),
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    completed_at TIMESTAMPTZ
);

COMMENT ON TABLE public.groups IS 'Saving groups with targets and distribution rules';

-- Group members table
CREATE TABLE IF NOT EXISTS public.group_members (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    group_id UUID NOT NULL REFERENCES public.groups(id) ON DELETE CASCADE,
    user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    role TEXT NOT NULL CHECK (role IN ('admin', 'member')),
    joined_at TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE(group_id, user_id)
);

COMMENT ON TABLE public.group_members IS 'Group membership and roles';

-- Contributions table
CREATE TABLE IF NOT EXISTS public.contributions (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    group_id UUID NOT NULL REFERENCES public.groups(id) ON DELETE CASCADE,
    user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    amount NUMERIC(15, 2) NOT NULL CHECK (amount > 0),
    proof_url TEXT,
    payment_method_id UUID REFERENCES public.payment_methods(id),
    status TEXT DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected')),
    notes TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    approved_at TIMESTAMPTZ,
    approved_by UUID REFERENCES public.profiles(id)
);

COMMENT ON TABLE public.contributions IS 'Member contributions to groups with approval workflow';

-- Withdrawals table
CREATE TABLE IF NOT EXISTS public.withdrawals (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    group_id UUID NOT NULL REFERENCES public.groups(id) ON DELETE CASCADE,
    admin_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    amount NUMERIC(15, 2) NOT NULL CHECK (amount > 0),
    recipient_id UUID REFERENCES public.profiles(id),
    payment_method_id UUID REFERENCES public.payment_methods(id),
    proof_url TEXT,
    status TEXT DEFAULT 'pending' CHECK (status IN ('pending', 'processing', 'completed', 'failed')),
    notes TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    completed_at TIMESTAMPTZ
);

COMMENT ON TABLE public.withdrawals IS 'Fund withdrawal requests by group admins';

-- Notifications table
CREATE TABLE IF NOT EXISTS public.notifications (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    type TEXT NOT NULL,
    title TEXT NOT NULL,
    message TEXT NOT NULL,
    payload JSONB,
    is_read BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

COMMENT ON TABLE public.notifications IS 'User notifications for app events';

-- Friendships table
CREATE TABLE IF NOT EXISTS public.friendships (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    requester_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    receiver_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    status TEXT DEFAULT 'pending' CHECK (status IN ('pending', 'accepted', 'rejected', 'blocked')),
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE(requester_id, receiver_id),
    CHECK (requester_id != receiver_id)
);

COMMENT ON TABLE public.friendships IS 'Friend connections between users';

-- Group media table (for carousel photos/videos)
CREATE TABLE IF NOT EXISTS public.group_media (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    group_id UUID NOT NULL REFERENCES public.groups(id) ON DELETE CASCADE,
    uploaded_by UUID NOT NULL REFERENCES public.profiles(id),
    media_url TEXT NOT NULL,
    media_type TEXT CHECK (media_type IN ('image', 'video')),
    caption TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

COMMENT ON TABLE public.group_media IS 'Photos and videos associated with groups';

-- -----------------------------------------------------------------
-- 3. CREATE INDEXES FOR PERFORMANCE
-- -----------------------------------------------------------------

CREATE INDEX idx_payment_methods_user_id ON public.payment_methods(user_id);
CREATE INDEX idx_groups_admin_id ON public.groups(admin_id);
CREATE INDEX idx_groups_status ON public.groups(status);
CREATE INDEX idx_group_members_group_id ON public.group_members(group_id);
CREATE INDEX idx_group_members_user_id ON public.group_members(user_id);
CREATE INDEX idx_contributions_group_id ON public.contributions(group_id);
CREATE INDEX idx_contributions_user_id ON public.contributions(user_id);
CREATE INDEX idx_contributions_status ON public.contributions(status);
CREATE INDEX idx_withdrawals_group_id ON public.withdrawals(group_id);
CREATE INDEX idx_notifications_user_id ON public.notifications(user_id);
CREATE INDEX idx_notifications_is_read ON public.notifications(is_read);
CREATE INDEX idx_friendships_requester_id ON public.friendships(requester_id);
CREATE INDEX idx_friendships_receiver_id ON public.friendships(receiver_id);
CREATE INDEX idx_friendships_status ON public.friendships(status);
CREATE INDEX idx_group_media_group_id ON public.group_media(group_id);

-- -----------------------------------------------------------------
-- 4. ENABLE ROW LEVEL SECURITY
-- -----------------------------------------------------------------

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.payment_methods ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.groups ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.group_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.contributions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.withdrawals ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.friendships ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.group_media ENABLE ROW LEVEL SECURITY;

-- -----------------------------------------------------------------
-- 5. CREATE RLS POLICIES
-- -----------------------------------------------------------------

-- Profiles policies
CREATE POLICY "Users can view all profiles"
    ON public.profiles FOR SELECT
    USING (TRUE);

CREATE POLICY "Users can update own profile"
    ON public.profiles FOR UPDATE
    USING (auth.uid() = id);

-- Payment methods policies (owner only)
CREATE POLICY "Users can view own payment methods"
    ON public.payment_methods FOR SELECT
    USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own payment methods"
    ON public.payment_methods FOR INSERT
    WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own payment methods"
    ON public.payment_methods FOR UPDATE
    USING (auth.uid() = user_id);

CREATE POLICY "Users can delete own payment methods"
    ON public.payment_methods FOR DELETE
    USING (auth.uid() = user_id);

-- Groups policies
CREATE POLICY "Members can view their groups"
    ON public.groups FOR SELECT
    USING (
        EXISTS (
            SELECT 1 FROM public.group_members
            WHERE group_members.group_id = groups.id
            AND group_members.user_id = auth.uid()
        )
    );

CREATE POLICY "Authenticated users can create groups"
    ON public.groups FOR INSERT
    WITH CHECK (auth.uid() = admin_id);

CREATE POLICY "Admins can update their groups"
    ON public.groups FOR UPDATE
    USING (auth.uid() = admin_id);

-- Group members policies
CREATE POLICY "Members can view group membership"
    ON public.group_members FOR SELECT
    USING (
        user_id = auth.uid() 
        OR EXISTS (
            SELECT 1 FROM public.group_members gm
            WHERE gm.group_id = group_members.group_id
            AND gm.user_id = auth.uid()
        )
    );

CREATE POLICY "Admins can add group members"
    ON public.group_members FOR INSERT
    WITH CHECK (
        EXISTS (
            SELECT 1 FROM public.groups
            WHERE groups.id = group_id
            AND groups.admin_id = auth.uid()
        )
    );

CREATE POLICY "Admins can remove group members"
    ON public.group_members FOR DELETE
    USING (
        EXISTS (
            SELECT 1 FROM public.groups
            WHERE groups.id = group_id
            AND groups.admin_id = auth.uid()
        )
    );

-- Contributions policies
CREATE POLICY "Group members can view contributions"
    ON public.contributions FOR SELECT
    USING (
        EXISTS (
            SELECT 1 FROM public.group_members
            WHERE group_members.group_id = contributions.group_id
            AND group_members.user_id = auth.uid()
        )
    );

CREATE POLICY "Group members can create contributions"
    ON public.contributions FOR INSERT
    WITH CHECK (
        auth.uid() = user_id
        AND EXISTS (
            SELECT 1 FROM public.group_members
            WHERE group_members.group_id = group_id
            AND group_members.user_id = auth.uid()
        )
    );

CREATE POLICY "Group admins can update contributions"
    ON public.contributions FOR UPDATE
    USING (
        EXISTS (
            SELECT 1 FROM public.groups
            WHERE groups.id = contributions.group_id
            AND groups.admin_id = auth.uid()
        )
    );

-- Withdrawals policies
CREATE POLICY "Group members can view withdrawals"
    ON public.withdrawals FOR SELECT
    USING (
        EXISTS (
            SELECT 1 FROM public.group_members
            WHERE group_members.group_id = withdrawals.group_id
            AND group_members.user_id = auth.uid()
        )
    );

CREATE POLICY "Group admins can create withdrawals"
    ON public.withdrawals FOR INSERT
    WITH CHECK (
        auth.uid() = admin_id
        AND EXISTS (
            SELECT 1 FROM public.groups
            WHERE groups.id = group_id
            AND groups.admin_id = auth.uid()
        )
    );

CREATE POLICY "Group admins can update withdrawals"
    ON public.withdrawals FOR UPDATE
    USING (auth.uid() = admin_id);

-- Notifications policies
CREATE POLICY "Users can view own notifications"
    ON public.notifications FOR SELECT
    USING (auth.uid() = user_id);

CREATE POLICY "Users can update own notifications"
    ON public.notifications FOR UPDATE
    USING (auth.uid() = user_id);

-- Friendships policies
CREATE POLICY "Users can view their friendships"
    ON public.friendships FOR SELECT
    USING (
        auth.uid() = requester_id 
        OR auth.uid() = receiver_id
    );

CREATE POLICY "Authenticated users can create friend requests"
    ON public.friendships FOR INSERT
    WITH CHECK (auth.uid() = requester_id);

CREATE POLICY "Involved users can update friendships"
    ON public.friendships FOR UPDATE
    USING (
        auth.uid() = requester_id 
        OR auth.uid() = receiver_id
    );

-- Group media policies
CREATE POLICY "Group members can view group media"
    ON public.group_media FOR SELECT
    USING (
        EXISTS (
            SELECT 1 FROM public.group_members
            WHERE group_members.group_id = group_media.group_id
            AND group_members.user_id = auth.uid()
        )
    );

CREATE POLICY "Group members can upload media"
    ON public.group_media FOR INSERT
    WITH CHECK (
        auth.uid() = uploaded_by
        AND EXISTS (
            SELECT 1 FROM public.group_members
            WHERE group_members.group_id = group_id
            AND group_members.user_id = auth.uid()
        )
    );

-- -----------------------------------------------------------------
-- 6. CREATE TRIGGERS
-- -----------------------------------------------------------------

-- Auto-create profile on user signup
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
    INSERT INTO public.profiles (id, full_name, date_of_birth, gender)
    VALUES (
        NEW.id,
        COALESCE(NEW.raw_user_meta_data->>'full_name', 'User'),
        COALESCE((NEW.raw_user_meta_data->>'date_of_birth')::date, CURRENT_DATE),
        NEW.raw_user_meta_data->>'gender'
    );
    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE TRIGGER on_auth_user_created
    AFTER INSERT ON auth.users
    FOR EACH ROW
    EXECUTE FUNCTION public.handle_new_user();

-- Update updated_at timestamp automatically
CREATE OR REPLACE FUNCTION public.update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER update_profiles_updated_at BEFORE UPDATE ON public.profiles
    FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_payment_methods_updated_at BEFORE UPDATE ON public.payment_methods
    FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_groups_updated_at BEFORE UPDATE ON public.groups
    FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_contributions_updated_at BEFORE UPDATE ON public.contributions
    FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_withdrawals_updated_at BEFORE UPDATE ON public.withdrawals
    FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_friendships_updated_at BEFORE UPDATE ON public.friendships
    FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- Auto-add admin as group member on group creation
CREATE OR REPLACE FUNCTION public.add_admin_as_member()
RETURNS TRIGGER AS $$
BEGIN
    INSERT INTO public.group_members (group_id, user_id, role)
    VALUES (NEW.id, NEW.admin_id, 'admin');
    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE TRIGGER on_group_created
    AFTER INSERT ON public.groups
    FOR EACH ROW
    EXECUTE FUNCTION public.add_admin_as_member();

-- -----------------------------------------------------------------
-- 7. STORAGE BUCKETS SETUP
-- -----------------------------------------------------------------
-- Note: Storage buckets must be created via Supabase Dashboard or API
-- The following are SQL representations for reference:

-- Bucket: transfer_proofs (private)
INSERT INTO storage.buckets (id, name, public)
VALUES ('transfer_proofs', 'transfer_proofs', FALSE)
ON CONFLICT (id) DO NOTHING;

-- Bucket: group_media (public)
INSERT INTO storage.buckets (id, name, public)
VALUES ('group_media', 'group_media', TRUE)
ON CONFLICT (id) DO NOTHING;

-- Bucket: profile_avatars (public)
INSERT INTO storage.buckets (id, name, public)
VALUES ('profile_avatars', 'profile_avatars', TRUE)
ON CONFLICT (id) DO NOTHING;

-- Storage policies for transfer_proofs
CREATE POLICY "Users can upload own transfer proofs"
    ON storage.objects FOR INSERT
    WITH CHECK (
        bucket_id = 'transfer_proofs'
        AND auth.uid()::text = (storage.foldername(name))[1]
    );

CREATE POLICY "Users can view own transfer proofs"
    ON storage.objects FOR SELECT
    USING (
        bucket_id = 'transfer_proofs'
        AND auth.uid()::text = (storage.foldername(name))[1]
    );

-- Storage policies for group_media
CREATE POLICY "Anyone can view group media"
    ON storage.objects FOR SELECT
    USING (bucket_id = 'group_media');

CREATE POLICY "Authenticated users can upload group media"
    ON storage.objects FOR INSERT
    WITH CHECK (
        bucket_id = 'group_media'
        AND auth.role() = 'authenticated'
    );

-- Storage policies for profile_avatars
CREATE POLICY "Anyone can view profile avatars"
    ON storage.objects FOR SELECT
    USING (bucket_id = 'profile_avatars');

CREATE POLICY "Users can upload own avatar"
    ON storage.objects FOR INSERT
    WITH CHECK (
        bucket_id = 'profile_avatars'
        AND auth.uid()::text = (storage.foldername(name))[1]
    );

CREATE POLICY "Users can update own avatar"
    ON storage.objects FOR UPDATE
    USING (
        bucket_id = 'profile_avatars'
        AND auth.uid()::text = (storage.foldername(name))[1]
    );

-- -----------------------------------------------------------------
-- END OF MIGRATION
-- -----------------------------------------------------------------
-- This migration creates a complete database schema for the
-- Save & Safe Together app with proper security policies and
-- automatic triggers for common operations.
-- 
-- Next steps:
-- 1. Run this migration in Supabase SQL Editor
-- 2. Verify all tables and policies are created
-- 3. Test with frontend application
-- 4. Monitor performance and adjust indexes as needed
-- -----------------------------------------------------------------
