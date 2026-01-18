-- Add status column to group_members
ALTER TABLE public.group_members 
ADD COLUMN IF NOT EXISTS status TEXT DEFAULT 'approved' 
CHECK (status IN ('pending', 'approved', 'rejected', 'invited'));

-- Update existing entries to approved
UPDATE public.group_members SET status = 'approved' WHERE status IS NULL;

-- POLICY UPDATES

-- 1. Allow users to REQUEST to join a group (Insert own row as pending)
DROP POLICY IF EXISTS "Admins can add group members" ON public.group_members;

CREATE POLICY "Users can join groups"
    ON public.group_members FOR INSERT
    WITH CHECK (
        auth.uid() = user_id  -- User adding themselves
        OR 
        EXISTS (              -- OR Admin adding someone
            SELECT 1 FROM public.groups
            WHERE groups.id = group_id
            AND groups.admin_id = auth.uid()
        )
    );

-- 2. Allow Admins to UPDATE member status (Approve/Reject)
-- We need to ensure specific update policy
DROP POLICY IF EXISTS "Admins can update group members" ON public.group_members; -- If exists
CREATE POLICY "Admins can update group members"
    ON public.group_members FOR UPDATE
    USING (
        EXISTS (
            SELECT 1 FROM public.groups
            WHERE groups.id = group_members.group_id
            AND groups.admin_id = auth.uid()
        )
    );

-- Ensure profiles are definitely viewable (Fix for Friend List visibility issues)
DROP POLICY IF EXISTS "Users can view all profiles" ON public.profiles;
CREATE POLICY "Users can view all profiles"
    ON public.profiles FOR SELECT
    USING (TRUE);
