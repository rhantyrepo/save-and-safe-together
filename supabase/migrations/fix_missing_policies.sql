-- =================================================================
-- Fix Missing RLS Policies
-- =================================================================

-- 1. Allow users to delete their own FRIENDSHIPS
--    (Needed for "Cancel Friend Request" and "Reject Friend Request")
CREATE POLICY "Users can delete their own friendships"
    ON public.friendships FOR DELETE
    USING (
        auth.uid() = requester_id 
        OR auth.uid() = receiver_id
    );

-- 2. Allow users to delete their own GROUP MEMBERSHIP
--    (Needed for "Leave Group" and "Reject Group Invitation")
CREATE POLICY "Users can leaf groups (delete own membership)"
    ON public.group_members FOR DELETE
    USING (
        auth.uid() = user_id
    );

-- 3. Allow users to delete their own ACCOUNT/PROFILE (Optional but recommended)
--    Note: Usually handled by Auth, but good for completeness if using explicit delete
CREATE POLICY "Users can delete own profile"
    ON public.profiles FOR DELETE
    USING (auth.uid() = id);

-- 4. Allow users to INSERT NOTIFICATIONS
--    (Needed if the app creates client-side notifications)
CREATE POLICY "Users can create notifications for themselves"
    ON public.notifications FOR INSERT
    WITH CHECK (auth.uid() = user_id);
