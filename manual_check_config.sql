-- =================================================================
-- CHECK SUPABASE CONFIGURATION
-- =================================================================
-- Run this script in the Supabase SQL Editor to inspect your 
-- current database schema, RLS policies, and storage configuration.
-- =================================================================

-- 1. LIST ALL TABLES AND COLUMNS
SELECT 
    t.table_name,
    c.column_name,
    c.data_type,
    c.is_nullable,
    c.column_default
FROM 
    information_schema.tables t
JOIN 
    information_schema.columns c ON t.table_name = c.table_name
WHERE 
    t.table_schema = 'public'
ORDER BY 
    t.table_name, c.ordinal_position;

-- 2. LIST ALL RLS POLICIES
SELECT
    schemaname,
    tablename,
    policyname,
    permissive,
    roles,
    cmd,
    qual,
    with_check
FROM
    pg_policies
WHERE
    schemaname = 'public'
ORDER BY
    tablename, policyname;

-- 3. CHECK RLS STATUS ON TABLES
SELECT
    relname AS table_name,
    CASE
        WHEN relrowsecurity THEN 'ENABLED'
        ELSE 'DISABLED'
    END AS rls_status
FROM
    pg_class
JOIN
    pg_namespace ON pg_namespace.oid = pg_class.relnamespace
WHERE
    relkind = 'r'
    AND nspname = 'public'
ORDER BY
    relname;

-- 4. LIST STORAGE BUCKETS
-- Note: 'storage.buckets' is in the 'storage' schema
SELECT 
    id, 
    name, 
    public, 
    avif_autodetection, 
    file_size_limit, 
    allowed_mime_types
FROM 
    storage.buckets;

-- 5. LIST STORAGE POLICIES
SELECT
    schemaname,
    tablename,
    policyname,
    permissive,
    roles,
    cmd,
    qual,
    with_check
FROM
    pg_policies
WHERE
    schemaname = 'storage'
ORDER BY
    tablename, policyname;

-- 6. LIST TRIGGERS
SELECT 
    event_object_table AS table_name,
    trigger_name,
    event_manipulation AS event,
    action_timing AS timing,
    action_statement AS action
FROM 
    information_schema.triggers
WHERE 
    event_object_schema = 'public'
ORDER BY 
    event_object_table, trigger_name;
