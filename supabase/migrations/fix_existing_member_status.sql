-- =================================================================
-- Fix Existing Group Members Status
-- =================================================================
-- This migration updates all existing group members to 'approved' status.
-- This ensures legacy members (added before the status column) and
-- any invited members are treated as active group members.

-- Set all NULL, 'invited', or 'pending' statuses to 'approved'
UPDATE public.group_members 
SET status = 'approved' 
WHERE status IS NULL 
   OR status = 'invited' 
   OR status = 'pending';
