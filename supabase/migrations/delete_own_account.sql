-- =================================================================
-- Save & Safe Together - Account Deletion MASTER FIX
-- =================================================================
-- 1. Auditing and Fixing ALL Foreign Key constraints that block deletion
-- 2. Enhanced deletion function with row count verification
-- =================================================================

-- Function to drop constraint if it exists
CREATE OR REPLACE FUNCTION drop_constraint_if_exists(t_name text, c_name text) RETURNS void AS $$
BEGIN
    IF EXISTS (SELECT 1 FROM information_schema.table_constraints WHERE table_name = t_name AND constraint_name = c_name) THEN
        EXECUTE 'ALTER TABLE ' || quote_ident(t_name) || ' DROP CONSTRAINT ' || quote_ident(c_name);
    END IF;
END;
$$ LANGUAGE plpgsql;

-- FIXING CONTRIBUTIONS
SELECT drop_constraint_if_exists('contributions', 'contributions_approved_by_fkey');
ALTER TABLE public.contributions ADD CONSTRAINT contributions_approved_by_fkey FOREIGN KEY (approved_by) REFERENCES public.profiles(id) ON DELETE SET NULL;

SELECT drop_constraint_if_exists('contributions', 'contributions_payment_method_id_fkey');
ALTER TABLE public.contributions ADD CONSTRAINT contributions_payment_method_id_fkey FOREIGN KEY (payment_method_id) REFERENCES public.payment_methods(id) ON DELETE SET NULL;

-- FIXING WITHDRAWALS
SELECT drop_constraint_if_exists('withdrawals', 'withdrawals_recipient_id_fkey');
ALTER TABLE public.withdrawals ADD CONSTRAINT withdrawals_recipient_id_fkey FOREIGN KEY (recipient_id) REFERENCES public.profiles(id) ON DELETE SET NULL;

SELECT drop_constraint_if_exists('withdrawals', 'withdrawals_payment_method_id_fkey');
ALTER TABLE public.withdrawals ADD CONSTRAINT withdrawals_payment_method_id_fkey FOREIGN KEY (payment_method_id) REFERENCES public.payment_methods(id) ON DELETE SET NULL;

-- FIXING GROUP MEDIA
SELECT drop_constraint_if_exists('group_media', 'group_media_uploaded_by_fkey');
ALTER TABLE public.group_media ADD CONSTRAINT group_media_uploaded_by_fkey FOREIGN KEY (uploaded_by) REFERENCES public.profiles(id) ON DELETE CASCADE;

-- (RE)CREATE MASTER DELETION FUNCTION
CREATE OR REPLACE FUNCTION delete_own_account()
RETURNS void AS $$
DECLARE
    deleted_count int;
BEGIN
    -- This will delete from auth.users, which cascades to public.profiles,
    -- and now our fixed constraints will handle the rest properly.
    DELETE FROM auth.users WHERE id = auth.uid();
    
    GET DIAGNOSTICS deleted_count = ROW_COUNT;
    
    IF deleted_count = 0 THEN
        RAISE EXCEPTION 'User record not found in auth.users. Perhaps session is invalid?';
    END IF;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

GRANT EXECUTE ON FUNCTION delete_own_account() TO authenticated;
