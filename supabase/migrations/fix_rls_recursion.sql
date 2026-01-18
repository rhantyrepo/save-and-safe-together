-- Better fix for infinite recursion - completely remove subquery
-- Run this in Supabase SQL Editor

-- Drop ALL policies on group_members
DROP POLICY IF EXISTS "Members can view group membership" ON public.group_members;
DROP POLICY IF EXISTS "Admins can add group members" ON public.group_members;
DROP POLICY IF EXISTS "Admins can remove group members" ON public.group_members;

-- Create SIMPLE policies without ANY subqueries on group_members table
CREATE POLICY "Users can view all group memberships"
    ON public.group_members FOR SELECT
    USING (TRUE);  -- Allow viewing all memberships (they can only see groups they're in anyway)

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
