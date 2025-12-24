-- Função para buscar schema de uma tabela
CREATE OR REPLACE FUNCTION public.get_table_schema_info(p_table_name text)
RETURNS TABLE (
  column_name text,
  data_type text,
  udt_name text,
  is_nullable text,
  column_default text,
  character_maximum_length integer,
  numeric_precision integer,
  ordinal_position integer,
  is_primary_key boolean,
  foreign_table_name text,
  foreign_column_name text
)
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT 
    c.column_name::text,
    c.data_type::text,
    c.udt_name::text,
    c.is_nullable::text,
    c.column_default::text,
    c.character_maximum_length::integer,
    c.numeric_precision::integer,
    c.ordinal_position::integer,
    CASE WHEN pk.column_name IS NOT NULL THEN true ELSE false END as is_primary_key,
    fk.foreign_table_name::text,
    fk.foreign_column_name::text
  FROM information_schema.columns c
  LEFT JOIN (
    SELECT kcu.column_name 
    FROM information_schema.table_constraints tc
    JOIN information_schema.key_column_usage kcu 
      ON tc.constraint_name = kcu.constraint_name 
      AND tc.table_schema = kcu.table_schema
    WHERE tc.table_name = p_table_name 
      AND tc.table_schema = 'public'
      AND tc.constraint_type = 'PRIMARY KEY'
  ) pk ON c.column_name = pk.column_name
  LEFT JOIN (
    SELECT 
      kcu.column_name,
      ccu.table_name as foreign_table_name, 
      ccu.column_name as foreign_column_name
    FROM information_schema.table_constraints tc
    JOIN information_schema.key_column_usage kcu 
      ON tc.constraint_name = kcu.constraint_name 
      AND tc.table_schema = kcu.table_schema
    JOIN information_schema.constraint_column_usage ccu 
      ON tc.constraint_name = ccu.constraint_name 
      AND tc.table_schema = ccu.table_schema
    WHERE tc.table_name = p_table_name 
      AND tc.table_schema = 'public'
      AND tc.constraint_type = 'FOREIGN KEY'
  ) fk ON c.column_name = fk.column_name
  WHERE c.table_schema = 'public' 
    AND c.table_name = p_table_name
  ORDER BY c.ordinal_position;
$$;

-- Função para buscar constraints de uma tabela
CREATE OR REPLACE FUNCTION public.get_table_constraints_info(p_table_name text)
RETURNS TABLE (
  constraint_name text,
  constraint_type text,
  column_name text,
  foreign_table_name text,
  foreign_column_name text
)
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT 
    tc.constraint_name::text,
    tc.constraint_type::text,
    kcu.column_name::text,
    ccu.table_name::text as foreign_table_name,
    ccu.column_name::text as foreign_column_name
  FROM information_schema.table_constraints tc
  JOIN information_schema.key_column_usage kcu 
    ON tc.constraint_name = kcu.constraint_name 
    AND tc.table_schema = kcu.table_schema
  LEFT JOIN information_schema.constraint_column_usage ccu 
    ON tc.constraint_name = ccu.constraint_name 
    AND tc.table_schema = ccu.table_schema
    AND tc.constraint_type = 'FOREIGN KEY'
  WHERE tc.table_name = p_table_name 
    AND tc.table_schema = 'public'
  ORDER BY tc.constraint_type, tc.constraint_name;
$$;