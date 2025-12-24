-- Tabela de pagamentos/transações
CREATE TABLE public.payments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID REFERENCES public.tenants(id) ON DELETE CASCADE,
  asaas_id TEXT UNIQUE,
  customer_id TEXT,
  customer_name TEXT,
  description TEXT,
  value DECIMAL(10,2) NOT NULL,
  net_value DECIMAL(10,2),
  billing_type TEXT,
  status TEXT NOT NULL,
  due_date DATE,
  payment_date TIMESTAMP WITH TIME ZONE,
  invoice_url TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Tabela de clientes do Asaas
CREATE TABLE public.asaas_customers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID REFERENCES public.tenants(id) ON DELETE CASCADE,
  asaas_id TEXT UNIQUE NOT NULL,
  name TEXT NOT NULL,
  email TEXT,
  cpf_cnpj TEXT,
  phone TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Habilitar RLS
ALTER TABLE public.payments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.asaas_customers ENABLE ROW LEVEL SECURITY;

-- RLS Policies para payments
CREATE POLICY "Super admins can manage all payments"
ON public.payments
FOR ALL
USING (public.has_role(auth.uid(), 'super_admin'));

CREATE POLICY "Tenant users can view their payments"
ON public.payments
FOR SELECT
USING (
  EXISTS (
    SELECT 1 FROM public.tenant_users
    WHERE tenant_users.user_id = auth.uid()
    AND tenant_users.tenant_id = payments.tenant_id
  )
);

-- RLS Policies para asaas_customers
CREATE POLICY "Super admins can manage all asaas_customers"
ON public.asaas_customers
FOR ALL
USING (public.has_role(auth.uid(), 'super_admin'));

CREATE POLICY "Tenant users can view their customers"
ON public.asaas_customers
FOR SELECT
USING (
  EXISTS (
    SELECT 1 FROM public.tenant_users
    WHERE tenant_users.user_id = auth.uid()
    AND tenant_users.tenant_id = asaas_customers.tenant_id
  )
);

-- Triggers para updated_at
CREATE TRIGGER update_payments_updated_at
BEFORE UPDATE ON public.payments
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_asaas_customers_updated_at
BEFORE UPDATE ON public.asaas_customers
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();