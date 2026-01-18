-- Allow group admins to read payment methods of group members
-- This is needed for the withdrawal process where admin needs to see member payment info

-- First, check if the policy already exists and drop it if needed
DROP POLICY IF EXISTS "Users can read payment methods of their group members" ON payment_methods;

-- Create policy to allow reading payment methods of group members
CREATE POLICY "Users can read payment methods of their group members"
ON payment_methods
FOR SELECT
USING (
  auth.uid() = user_id  -- Users can always read their own
  OR
  -- Or if the requesting user is in a group with this payment method owner
  EXISTS (
    SELECT 1 FROM group_members gm1
    JOIN group_members gm2 ON gm1.group_id = gm2.group_id
    WHERE gm1.user_id = auth.uid()
    AND gm2.user_id = payment_methods.user_id
    AND gm1.status = 'approved'
    AND gm2.status = 'approved'
  )
);
