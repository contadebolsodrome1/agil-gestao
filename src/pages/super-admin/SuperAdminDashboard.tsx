import { Building2, Users, CreditCard, TrendingUp, AlertCircle, ArrowUpRight, ArrowDownRight } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';

const stats = [
  {
    title: 'Total de Empresas',
    value: '247',
    change: '+12%',
    trend: 'up',
    icon: Building2,
  },
  {
    title: 'Usuários Ativos',
    value: '1,842',
    change: '+8%',
    trend: 'up',
    icon: Users,
  },
  {
    title: 'MRR',
    value: 'R$ 45.280',
    change: '+15%',
    trend: 'up',
    icon: CreditCard,
  },
  {
    title: 'Churn Rate',
    value: '2.4%',
    change: '-0.3%',
    trend: 'down',
    icon: TrendingUp,
  },
];

const recentTenants = [
  { name: 'Restaurante Sabor & Arte', plan: 'Pro', status: 'active', date: '2024-01-15' },
  { name: 'Loja Fashion Style', plan: 'Starter', status: 'trial', date: '2024-01-14' },
  { name: 'Barbearia Premium', plan: 'Pro', status: 'active', date: '2024-01-13' },
  { name: 'Mercado do João', plan: 'Business', status: 'active', date: '2024-01-12' },
  { name: 'Studio Pilates Vida', plan: 'Starter', status: 'suspended', date: '2024-01-11' },
];

const alerts = [
  { type: 'warning', message: '5 empresas com pagamento pendente', time: '2h atrás' },
  { type: 'error', message: 'Falha na integração Asaas', time: '4h atrás' },
  { type: 'info', message: '12 novos cadastros hoje', time: '6h atrás' },
];

export default function SuperAdminDashboard() {
  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold">Dashboard</h1>
        <p className="text-muted-foreground">Visão geral da plataforma IMPULSO</p>
      </div>

      {/* Stats Grid */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        {stats.map((stat) => (
          <Card key={stat.title} variant="interactive">
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">
                {stat.title}
              </CardTitle>
              <stat.icon className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{stat.value}</div>
              <div className="flex items-center gap-1 mt-1">
                {stat.trend === 'up' ? (
                  <ArrowUpRight className="h-4 w-4 text-green-500" />
                ) : (
                  <ArrowDownRight className="h-4 w-4 text-green-500" />
                )}
                <span className="text-sm text-green-500">{stat.change}</span>
                <span className="text-sm text-muted-foreground">vs mês anterior</span>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Content Grid */}
      <div className="grid gap-6 lg:grid-cols-3">
        {/* Recent Tenants */}
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>Empresas Recentes</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {recentTenants.map((tenant, i) => (
                <div
                  key={i}
                  className="flex items-center justify-between p-3 rounded-lg hover:bg-muted/50 transition-colors"
                >
                  <div className="flex items-center gap-3">
                    <div className="h-10 w-10 rounded-lg bg-primary/10 flex items-center justify-center">
                      <Building2 className="h-5 w-5 text-primary" />
                    </div>
                    <div>
                      <p className="font-medium">{tenant.name}</p>
                      <p className="text-sm text-muted-foreground">{tenant.date}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <Badge variant="muted">{tenant.plan}</Badge>
                    <Badge
                      variant={
                        tenant.status === 'active'
                          ? 'success'
                          : tenant.status === 'trial'
                          ? 'warning'
                          : 'destructive'
                      }
                    >
                      {tenant.status === 'active'
                        ? 'Ativo'
                        : tenant.status === 'trial'
                        ? 'Trial'
                        : 'Suspenso'}
                    </Badge>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* Alerts */}
        <Card>
          <CardHeader>
            <CardTitle>Alertas do Sistema</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {alerts.map((alert, i) => (
                <div
                  key={i}
                  className="flex items-start gap-3 p-3 rounded-lg bg-muted/50"
                >
                  <AlertCircle
                    className={`h-5 w-5 mt-0.5 ${
                      alert.type === 'error'
                        ? 'text-destructive'
                        : alert.type === 'warning'
                        ? 'text-yellow-500'
                        : 'text-primary'
                    }`}
                  />
                  <div className="flex-1">
                    <p className="text-sm font-medium">{alert.message}</p>
                    <p className="text-xs text-muted-foreground">{alert.time}</p>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
