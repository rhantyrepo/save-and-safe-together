-- FIX: Update group_members status constraint to include 'invited'
-- This fixes the Error 23514 (check constraint violation)

-- 1. Drop the old constraint if it exists
ALTER TABLE public.group_members DROP CONSTRAINT IF EXISTS group_members_status_check;

-- 2. Add the updated constraint
ALTER TABLE public.group_members 
ADD CONSTRAINT group_members_status_check 
CHECK (status IN ('pending', 'approved', 'rejected', 'invited'));

-- 3. Double check and fix profile visibility (Ensures friend list shows up)
DROP POLICY IF EXISTS "Users can view all profiles" ON public.profiles;
CREATE POLICY "Users can view all profiles" 
ON public.profiles FOR SELECT 
USING (TRUE);

-- 4. Ensure friendships are also viewable (Internal check)
DROP POLICY IF EXISTS "Users can view their friendships" ON public.friendships;
CREATE POLICY "Users can view their friendships"
ON public.friendships FOR SELECT
USING (auth.uid() = requester_id OR auth.uid() = receiver_id);
