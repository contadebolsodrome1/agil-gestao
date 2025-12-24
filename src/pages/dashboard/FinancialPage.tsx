import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { FinancialStatsCard } from "@/components/financial/FinancialStatsCard";
import { PaymentsTable } from "@/components/financial/PaymentsTable";
import { AsaasSetup } from "@/components/financial/AsaasSetup";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import {
  DollarSign,
  Search,
  AlertTriangle,
  CreditCard,
  Clock,
  Loader2,
  Receipt
} from "lucide-react";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

export default function TenantFinancialPage() {
  const [isLoading, setIsLoading] = useState(true);
  const [checkingConfig, setCheckingConfig] = useState(true);
  const [hasAsaasConfig, setHasAsaasConfig] = useState(false);
  const [tenantId, setTenantId] = useState<string | null>(null);
  const [payments, setPayments] = useState<any[]>([]);
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [searchTerm, setSearchTerm] = useState("");
  const [stats, setStats] = useState({
    total: 0,
    received: 0,
    pending: 0,
    overdue: 0,
    receivedCount: 0,
    pendingCount: 0,
    overdueCount: 0
  });

  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat('pt-BR', {
      style: 'currency',
      currency: 'BRL'
    }).format(value || 0);
  };

  const checkAsaasConfiguration = async () => {
    setCheckingConfig(true);
    try {
      // Get current user
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        console.log('No user found');
        setCheckingConfig(false);
        return;
      }

      // Get tenant for current user
      const { data: tenantUser, error: tenantError } = await supabase
        .from('tenant_users')
        .select('tenant_id')
        .eq('user_id', user.id)
        .single();

      if (tenantError || !tenantUser) {
        console.error('Error getting tenant:', tenantError);
        setCheckingConfig(false);
        return;
      }

      setTenantId(tenantUser.tenant_id);

      // Check if tenant has Asaas integration configured
      const { data: integration, error: integrationError } = await supabase
        .from('tenant_integrations')
        .select('*')
        .eq('tenant_id', tenantUser.tenant_id)
        .eq('integration_name', 'asaas')
        .eq('is_enabled', true)
        .maybeSingle();

      if (integrationError) {
        console.error('Error checking integration:', integrationError);
      }

      const config = integration?.config as Record<string, any> | null;
      const hasConfig = !!(integration && config?.api_key);
      setHasAsaasConfig(hasConfig);

      console.log('Asaas config status:', hasConfig ? 'configured' : 'not configured');
    } catch (err) {
      console.error('Error checking Asaas config:', err);
    } finally {
      setCheckingConfig(false);
    }
  };

  const fetchPayments = async () => {
    setIsLoading(true);
    try {
      let query = supabase
        .from('payments')
        .select('*')
        .order('created_at', { ascending: false });

      if (statusFilter !== "all") {
        query = query.eq('status', statusFilter);
      }

      if (searchTerm) {
        query = query.or(`customer_name.ilike.%${searchTerm}%,description.ilike.%${searchTerm}%`);
      }

      const { data, error } = await query.limit(100);

      if (error) {
        console.error('Error fetching payments:', error);
        toast.error('Erro ao carregar cobranças');
        return;
      }

      setPayments(data || []);

      // Calculate stats
      let received = 0, pending = 0, overdue = 0;
      let receivedCount = 0, pendingCount = 0, overdueCount = 0;

      (data || []).forEach((p: { status: string; value: number }) => {
        if (p.status === 'RECEIVED' || p.status === 'CONFIRMED') {
          received += Number(p.value);
          receivedCount++;
        } else if (p.status === 'PENDING') {
          pending += Number(p.value);
          pendingCount++;
        } else if (p.status === 'OVERDUE') {
          overdue += Number(p.value);
          overdueCount++;
        }
      });

      setStats({
        total: (data || []).length,
        received,
        pending,
        overdue,
        receivedCount,
        pendingCount,
        overdueCount
      });
    } catch (err) {
      console.error('Error:', err);
      toast.error('Erro ao carregar dados financeiros');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    checkAsaasConfiguration();
  }, []);

  useEffect(() => {
    if (hasAsaasConfig) {
      fetchPayments();
    }
  }, [hasAsaasConfig, statusFilter, searchTerm]);

  // Show loading while checking config
  if (checkingConfig) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  // Show setup if no Asaas config
  if (!hasAsaasConfig && tenantId) {
    return (
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-bold">Financeiro</h1>
          <p className="text-muted-foreground">
            Configure sua conta para começar
          </p>
        </div>
        <AsaasSetup tenantId={tenantId} onConfigured={checkAsaasConfiguration} />
      </div>
    );
  }

  // No tenant found
  if (!tenantId) {
    return (
      <div className="flex items-center justify-center h-64">
        <p className="text-muted-foreground">Você não está vinculado a nenhuma empresa</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold">Financeiro</h1>
        <p className="text-muted-foreground">
          Gerencie suas cobranças e pagamentos
        </p>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <FinancialStatsCard
          title="Total de Cobranças"
          value={stats.total.toString()}
          icon={Receipt}
          iconColor="text-primary"
          iconBg="bg-primary/10"
        />
        <FinancialStatsCard
          title="Recebido"
          value={formatCurrency(stats.received)}
          subtitle={`${stats.receivedCount} cobranças`}
          icon={DollarSign}
          iconColor="text-success"
          iconBg="bg-success/10"
        />
        <FinancialStatsCard
          title="Pendente"
          value={formatCurrency(stats.pending)}
          subtitle={`${stats.pendingCount} cobranças`}
          icon={Clock}
          iconColor="text-warning"
          iconBg="bg-warning/10"
        />
        <FinancialStatsCard
          title="Em Atraso"
          value={formatCurrency(stats.overdue)}
          subtitle={`${stats.overdueCount} cobranças`}
          icon={AlertTriangle}
          iconColor="text-destructive"
          iconBg="bg-destructive/10"
        />
      </div>

      {/* Payments List */}
      <Card>
        <CardHeader>
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <CardTitle className="flex items-center gap-2">
              <CreditCard className="h-5 w-5" />
              Cobranças
            </CardTitle>
            <div className="flex flex-col sm:flex-row gap-2 w-full sm:w-auto">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Buscar..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-9 w-full sm:w-[200px]"
                />
              </div>
              <Select value={statusFilter} onValueChange={setStatusFilter}>
                <SelectTrigger className="w-full sm:w-[150px]">
                  <SelectValue placeholder="Status" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Todos</SelectItem>
                  <SelectItem value="PENDING">Pendente</SelectItem>
                  <SelectItem value="RECEIVED">Recebido</SelectItem>
                  <SelectItem value="CONFIRMED">Confirmado</SelectItem>
                  <SelectItem value="OVERDUE">Vencido</SelectItem>
                  <SelectItem value="REFUNDED">Reembolsado</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="flex items-center justify-center py-12">
              <Loader2 className="h-8 w-8 animate-spin text-primary" />
            </div>
          ) : (
            <PaymentsTable payments={payments} />
          )}
        </CardContent>
      </Card>
    </div>
  );
}
