import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { FinancialStatsCard } from "@/components/financial/FinancialStatsCard";
import { PaymentsTable } from "@/components/financial/PaymentsTable";
import { PlansManagement } from "@/components/financial/PlansManagement";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import {
  DollarSign,
  TrendingUp,
  AlertTriangle,
  CreditCard,
  RefreshCw,
  Wallet,
  Clock,
  Loader2,
  Users,
  BarChart3,
  Receipt
} from "lucide-react";

interface DashboardData {
  balance: {
    balance: number;
    totalPending: number;
    totalOverdue: number;
  } | null;
  statistics: {
    pending: { quantity: number; value: number };
    received: { quantity: number; value: number };
    overdue: { quantity: number; value: number };
  } | null;
  recentPayments: any[];
  monthly: {
    revenue: number;
    pending: number;
    overdue: number;
    count: number;
  };
}

export default function FinancialPage() {
  const [isLoading, setIsLoading] = useState(true);
  const [isSyncing, setIsSyncing] = useState(false);
  const [dashboardData, setDashboardData] = useState<DashboardData | null>(null);
  const [dbPayments, setDbPayments] = useState<any[]>([]);

  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat('pt-BR', {
      style: 'currency',
      currency: 'BRL'
    }).format(value || 0);
  };

  const fetchDashboardData = async () => {
    setIsLoading(true);
    try {
      const { data, error } = await supabase.functions.invoke('asaas-get-dashboard');

      if (error) {
        console.error('Error fetching dashboard:', error);
        toast.error('Erro ao carregar dados do Asaas');
        return;
      }

      if (data.error) {
        toast.error(data.error);
        return;
      }

      setDashboardData(data);
    } catch (err) {
      console.error('Error:', err);
      toast.error('Erro ao carregar dados financeiros');
    } finally {
      setIsLoading(false);
    }
  };

  const fetchDbPayments = async () => {
    const { data, error } = await supabase
      .from('payments')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(50);

    if (!error && data) {
      setDbPayments(data);
    }
  };

  const syncPayments = async () => {
    setIsSyncing(true);
    try {
      await fetchDashboardData();
      await fetchDbPayments();
      toast.success('Dados sincronizados com sucesso');
    } finally {
      setIsSyncing(false);
    }
  };

  useEffect(() => {
    fetchDashboardData();
    fetchDbPayments();
  }, []);


  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  const balance = dashboardData?.balance;
  const stats = dashboardData?.statistics;
  const monthly = dashboardData?.monthly;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">Financeiro</h1>
          <p className="text-muted-foreground">
            Visão geral financeira e faturamento da plataforma
          </p>
        </div>
        <Button onClick={syncPayments} disabled={isSyncing}>
          <RefreshCw className={`h-4 w-4 mr-2 ${isSyncing ? 'animate-spin' : ''}`} />
          Sincronizar
        </Button>
      </div>

      {/* Main Tabs */}
      <Tabs defaultValue="overview" className="space-y-4">
        <TabsList>
          <TabsTrigger value="overview" className="gap-2">
            <BarChart3 className="h-4 w-4" />
            Visão Geral
          </TabsTrigger>
          <TabsTrigger value="billing" className="gap-2">
            <Receipt className="h-4 w-4" />
            Planos e Faturamento
          </TabsTrigger>
          <TabsTrigger value="payments" className="gap-2">
            <CreditCard className="h-4 w-4" />
            Cobranças
          </TabsTrigger>
        </TabsList>

        {/* Tab: Visão Geral */}
        <TabsContent value="overview" className="space-y-4">
          {/* Stats Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <FinancialStatsCard
              title="Saldo Disponível"
              value={formatCurrency(balance?.balance || 0)}
              icon={Wallet}
              iconColor="text-success"
              iconBg="bg-success/10"
            />
            <FinancialStatsCard
              title="A Receber (Pendente)"
              value={formatCurrency(balance?.totalPending || stats?.pending?.value || 0)}
              subtitle={`${stats?.pending?.quantity || 0} cobranças`}
              icon={Clock}
              iconColor="text-warning"
              iconBg="bg-warning/10"
            />
            <FinancialStatsCard
              title="Recebido (Total)"
              value={formatCurrency(stats?.received?.value || 0)}
              subtitle={`${stats?.received?.quantity || 0} pagamentos`}
              icon={DollarSign}
              iconColor="text-primary"
              iconBg="bg-primary/10"
            />
            <FinancialStatsCard
              title="Em Atraso"
              value={formatCurrency(balance?.totalOverdue || stats?.overdue?.value || 0)}
              subtitle={`${stats?.overdue?.quantity || 0} cobranças`}
              icon={AlertTriangle}
              iconColor="text-destructive"
              iconBg="bg-destructive/10"
            />
          </div>

          {/* Monthly Summary */}
          {monthly && (
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <TrendingUp className="h-5 w-5" />
                  Resumo do Mês
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
                  <div className="text-center p-4 bg-muted rounded-lg">
                    <p className="text-sm text-muted-foreground">Cobranças</p>
                    <p className="text-2xl font-bold">{monthly.count}</p>
                  </div>
                  <div className="text-center p-4 bg-success/10 rounded-lg">
                    <p className="text-sm text-muted-foreground">Recebido</p>
                    <p className="text-2xl font-bold text-success">{formatCurrency(monthly.revenue)}</p>
                  </div>
                  <div className="text-center p-4 bg-warning/10 rounded-lg">
                    <p className="text-sm text-muted-foreground">Pendente</p>
                    <p className="text-2xl font-bold text-warning">{formatCurrency(monthly.pending)}</p>
                  </div>
                  <div className="text-center p-4 bg-destructive/10 rounded-lg">
                    <p className="text-sm text-muted-foreground">Vencido</p>
                    <p className="text-2xl font-bold text-destructive">{formatCurrency(monthly.overdue)}</p>
                  </div>
                </div>
              </CardContent>
            </Card>
          )}
        </TabsContent>

        {/* Tab: Planos e Faturamento */}
        <TabsContent value="billing" className="space-y-4">
          <PlansManagement />
        </TabsContent>

        {/* Tab: Cobranças */}
        <TabsContent value="payments" className="space-y-4">
          <Tabs defaultValue="asaas">
            <TabsList>
              <TabsTrigger value="asaas">Pagamentos Asaas</TabsTrigger>
              <TabsTrigger value="database">Pagamentos no Sistema</TabsTrigger>
            </TabsList>

            <TabsContent value="asaas" className="mt-4">
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <CreditCard className="h-5 w-5" />
                    Últimos Pagamentos do Asaas
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <PaymentsTable
                    payments={(dashboardData?.recentPayments || []).map((p: any) => ({
                      id: p.id,
                      asaas_id: p.id,
                      customer_name: p.customerName,
                      customer_id: p.customer,
                      description: p.description,
                      value: p.value,
                      billing_type: p.billingType,
                      status: p.status,
                      due_date: p.dueDate,
                      payment_date: p.paymentDate || p.confirmedDate,
                      invoice_url: p.invoiceUrl
                    }))}
                  />
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="database" className="mt-4">
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <CreditCard className="h-5 w-5" />
                    Pagamentos Salvos no Sistema
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <PaymentsTable payments={dbPayments} />
                </CardContent>
              </Card>
            </TabsContent>
          </Tabs>
        </TabsContent>
      </Tabs>
    </div>
  );
}
