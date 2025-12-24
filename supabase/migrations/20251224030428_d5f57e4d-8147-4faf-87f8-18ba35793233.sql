-- Criar tabela para associar módulos específicos a usuários
CREATE TABLE public.user_modules (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  module_id uuid NOT NULL REFERENCES public.modules(id) ON DELETE CASCADE,
  created_at timestamptz DEFAULT now(),
  UNIQUE(user_id, module_id)
);

-- Habilitar RLS
ALTER TABLE public.user_modules ENABLE ROW LEVEL SECURITY;

-- Policy: Super admins podem gerenciar todos os user_modules
CREATE POLICY "Super admins can manage user_modules"
  ON public.user_modules FOR ALL
  USING (has_role(auth.uid(), 'super_admin'));

-- Policy: Usuários podem ver seus próprios módulos
CREATE POLICY "Users can view their own modules"
  ON public.user_modules FOR SELECT
  USING (auth.uid() = user_id);

-- Criar índices para melhorar performance
CREATE INDEX idx_user_modules_user_id ON public.user_modules(user_id);
CREATE INDEX idx_user_modules_module_id ON public.user_modules(module_id);