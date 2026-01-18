-- =================================================================
-- Allow Users to Accept/Reject Their Own Group Invitations
-- =================================================================
-- The existing policy only allows GROUP ADMINS to update members.
-- This new policy allows INVITED USERS to update their own row 
-- to accept (status = 'approved') or reject (delete the row).

-- 1. Allow users to UPDATE their OWN membership row
CREATE POLICY "Users can accept their invitations"
    ON public.group_members FOR UPDATE
    USING (auth.uid() = user_id);

-- Note: Users can already delete their own row via "Users can leaf groups" policy.
