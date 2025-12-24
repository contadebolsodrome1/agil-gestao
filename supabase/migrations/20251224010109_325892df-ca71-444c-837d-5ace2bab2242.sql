-- Tabela de módulos disponíveis no sistema
CREATE TABLE public.modules (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  slug TEXT UNIQUE NOT NULL,
  name TEXT NOT NULL,
  description TEXT,
  price DECIMAL(10,2) DEFAULT 0,
  is_active BOOLEAN DEFAULT true,
  icon TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Tabela de planos de assinatura
CREATE TABLE public.plans (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  slug TEXT UNIQUE NOT NULL,
  name TEXT NOT NULL,
  description TEXT,
  price DECIMAL(10,2) NOT NULL DEFAULT 0,
  is_active BOOLEAN DEFAULT true,
  is_popular BOOLEAN DEFAULT false,
  max_users INTEGER DEFAULT 5,
  features JSONB DEFAULT '[]',
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Tabela de relacionamento N:N entre planos e módulos
CREATE TABLE public.plan_modules (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  plan_id UUID REFERENCES public.plans(id) ON DELETE CASCADE NOT NULL,
  module_id UUID REFERENCES public.modules(id) ON DELETE CASCADE NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  UNIQUE(plan_id, module_id)
);

-- Enable RLS
ALTER TABLE public.modules ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.plans ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.plan_modules ENABLE ROW LEVEL SECURITY;

-- RLS Policies para modules
CREATE POLICY "Super admins can manage modules"
ON public.modules FOR ALL
USING (has_role(auth.uid(), 'super_admin'::app_role));

CREATE POLICY "Anyone can view active modules"
ON public.modules FOR SELECT
USING (is_active = true);

-- RLS Policies para plans
CREATE POLICY "Super admins can manage plans"
ON public.plans FOR ALL
USING (has_role(auth.uid(), 'super_admin'::app_role));

CREATE POLICY "Anyone can view active plans"
ON public.plans FOR SELECT
USING (is_active = true);

-- RLS Policies para plan_modules
CREATE POLICY "Super admins can manage plan_modules"
ON public.plan_modules FOR ALL
USING (has_role(auth.uid(), 'super_admin'::app_role));

CREATE POLICY "Anyone can view plan_modules"
ON public.plan_modules FOR SELECT
USING (true);

-- Triggers para updated_at
CREATE TRIGGER update_modules_updated_at
  BEFORE UPDATE ON public.modules
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_plans_updated_at
  BEFORE UPDATE ON public.plans
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

-- Seed: Módulos iniciais
INSERT INTO public.modules (slug, name, description, price, icon) VALUES
  ('pdv', 'PDV', 'Ponto de venda completo com controle de caixa', 49.90, 'ShoppingCart'),
  ('estoque', 'Estoque', 'Controle de estoque e inventário', 29.90, 'Package'),
  ('financeiro', 'Financeiro', 'Gestão financeira completa', 39.90, 'DollarSign'),
  ('agendamento', 'Agendamento', 'Agenda de serviços e compromissos', 34.90, 'Calendar'),
  ('delivery', 'Delivery', 'Gestão de entregas e pedidos', 44.90, 'Truck'),
  ('crm', 'CRM', 'Gestão de relacionamento com clientes', 39.90, 'Users');

-- Seed: Planos iniciais
INSERT INTO public.plans (slug, name, description, price, max_users, is_popular, features) VALUES
  ('starter', 'Starter', 'Para pequenos negócios que estão começando', 49.00, 3, false, '["Suporte por email", "1 usuário", "Relatórios básicos"]'),
  ('pro', 'Pro', 'Para empresas em crescimento', 199.00, 10, true, '["Suporte prioritário", "Até 10 usuários", "Relatórios avançados", "API de integração"]'),
  ('business', 'Business', 'Solução completa para grandes operações', 399.00, 25, false, '["Suporte 24/7", "Usuários ilimitados", "Relatórios personalizados", "API completa", "Gerente de conta dedicado"]');

-- Seed: Relacionamento plan_modules
INSERT INTO public.plan_modules (plan_id, module_id)
SELECT p.id, m.id FROM public.plans p, public.modules m
WHERE p.slug = 'starter' AND m.slug = 'pdv';

INSERT INTO public.plan_modules (plan_id, module_id)
SELECT p.id, m.id FROM public.plans p, public.modules m
WHERE p.slug = 'pro' AND m.slug IN ('pdv', 'estoque', 'financeiro');

INSERT INTO public.plan_modules (plan_id, module_id)
SELECT p.id, m.id FROM public.plans p, public.modules m
WHERE p.slug = 'business' AND m.slug IN ('pdv', 'estoque', 'financeiro', 'delivery', 'crm', 'agendamento');