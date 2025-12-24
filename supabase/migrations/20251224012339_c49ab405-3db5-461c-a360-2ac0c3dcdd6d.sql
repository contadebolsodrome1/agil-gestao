-- Tabela para relacionar módulos com suas tabelas de banco
CREATE TABLE public.module_tables (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  module_id UUID NOT NULL REFERENCES public.modules(id) ON DELETE CASCADE,
  table_name TEXT NOT NULL,
  table_type TEXT DEFAULT 'main', -- 'main', 'auxiliary', 'log'
  description TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  UNIQUE(module_id, table_name)
);

-- Tabela para conexões/dependências entre módulos
CREATE TABLE public.module_connections (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  source_module_id UUID NOT NULL REFERENCES public.modules(id) ON DELETE CASCADE,
  target_module_id UUID NOT NULL REFERENCES public.modules(id) ON DELETE CASCADE,
  connection_type TEXT DEFAULT 'depends_on', -- 'depends_on', 'optional', 'integrates_with'
  description TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  UNIQUE(source_module_id, target_module_id),
  CHECK (source_module_id != target_module_id)
);

-- Enable RLS
ALTER TABLE public.module_tables ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.module_connections ENABLE ROW LEVEL SECURITY;

-- RLS policies for module_tables
CREATE POLICY "Anyone can view module_tables"
ON public.module_tables
FOR SELECT
USING (true);

CREATE POLICY "Super admins can manage module_tables"
ON public.module_tables
FOR ALL
USING (has_role(auth.uid(), 'super_admin'::app_role));

-- RLS policies for module_connections
CREATE POLICY "Anyone can view module_connections"
ON public.module_connections
FOR SELECT
USING (true);

CREATE POLICY "Super admins can manage module_connections"
ON public.module_connections
FOR ALL
USING (has_role(auth.uid(), 'super_admin'::app_role));

-- Trigger for updated_at on module_tables
CREATE TRIGGER update_module_tables_updated_at
BEFORE UPDATE ON public.module_tables
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();