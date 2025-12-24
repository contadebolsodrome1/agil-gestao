-- Create table for tenant-specific integrations
CREATE TABLE public.tenant_integrations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  integration_name TEXT NOT NULL,
  is_enabled BOOLEAN DEFAULT false,
  config JSONB DEFAULT '{}'::jsonb,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  UNIQUE(tenant_id, integration_name)
);

-- Enable RLS
ALTER TABLE public.tenant_integrations ENABLE ROW LEVEL SECURITY;

-- Super admins can manage all tenant integrations
CREATE POLICY "Super admins can manage all tenant integrations"
ON public.tenant_integrations
FOR ALL
USING (has_role(auth.uid(), 'super_admin'::app_role));

-- Tenant users can view their own integrations
CREATE POLICY "Tenant users can view their integrations"
ON public.tenant_integrations
FOR SELECT
USING (
  EXISTS (
    SELECT 1 FROM tenant_users
    WHERE tenant_users.user_id = auth.uid()
    AND tenant_users.tenant_id = tenant_integrations.tenant_id
  )
);

-- Tenant admins can manage their integrations
CREATE POLICY "Tenant admins can manage their integrations"
ON public.tenant_integrations
FOR ALL
USING (
  EXISTS (
    SELECT 1 FROM tenant_users
    WHERE tenant_users.user_id = auth.uid()
    AND tenant_users.tenant_id = tenant_integrations.tenant_id
    AND tenant_users.role = 'admin'
  )
);

-- Create trigger for updated_at
CREATE TRIGGER update_tenant_integrations_updated_at
BEFORE UPDATE ON public.tenant_integrations
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();