-- ==========================================
-- Migration: Fix Group Creation RLS & Constraints
-- ==========================================
-- Run this script in the Supabase SQL Editor to resolve the 
-- "new row violates row-level security policy" error.

-- 1. Fix Group SELECT Policy
-- The current policy only allows members to see groups. 
-- When you first create a group, you aren't technically a member yet
-- (the trigger runs AFTER the insert), so the RETURNING clause fails.
-- This new policy explicitly allows the admin (creator) to view it.
DROP POLICY IF EXISTS "Members can view their groups" ON public.groups;
CREATE POLICY "Admins and members can view groups"
    ON public.groups FOR SELECT
    USING (
        auth.uid() = admin_id 
        OR EXISTS (
            SELECT 1 FROM public.group_members
            WHERE group_members.group_id = groups.id
            AND group_members.user_id = auth.uid()
        )
    );

-- 2. Make distribution_type check case-insensitive
-- This prevents errors if the app sends 'equal' instead of 'Equal'.
ALTER TABLE public.groups DROP CONSTRAINT IF EXISTS groups_distribution_type_check;
ALTER TABLE public.groups ADD CONSTRAINT groups_distribution_type_check 
    CHECK (lower(distribution_type) IN ('equal', 'contribution'));

-- 3. Fix Group Media SELECT Policy (Consistency)
-- Allows the group admin to see media even if the membership table sync is slightly delayed.
DROP POLICY IF EXISTS "Group members can view group media" ON public.group_media;
CREATE POLICY "Admins and members can view group media"
    ON public.group_media FOR SELECT
    USING (
        EXISTS (
            SELECT 1 FROM public.groups
            WHERE public.groups.id = public.group_media.group_id
            AND public.groups.admin_id = auth.uid()
        )
        OR EXISTS (
            SELECT 1 FROM public.group_members
            WHERE public.group_members.group_id = public.group_media.group_id
            AND public.group_members.user_id = auth.uid()
        )
    );
