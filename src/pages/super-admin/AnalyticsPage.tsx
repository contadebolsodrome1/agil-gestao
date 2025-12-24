import { BarChart3, TrendingUp, Users, Building2, ArrowUpRight, ArrowDownRight } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, BarChart, Bar, PieChart, Pie, Cell } from 'recharts';

const revenueData = [
  { month: 'Jan', value: 32000 },
  { month: 'Fev', value: 35000 },
  { month: 'Mar', value: 38000 },
  { month: 'Abr', value: 36000 },
  { month: 'Mai', value: 42000 },
  { month: 'Jun', value: 45280 },
];

const userGrowth = [
  { month: 'Jan', new: 120, churned: 15 },
  { month: 'Fev', new: 145, churned: 18 },
  { month: 'Mar', new: 160, churned: 12 },
  { month: 'Abr', new: 138, churned: 20 },
  { month: 'Mai', new: 175, churned: 14 },
  { month: 'Jun', new: 190, churned: 16 },
];

const planDistribution = [
  { name: 'Starter', value: 45, color: 'hsl(var(--muted-foreground))' },
  { name: 'Pro', value: 35, color: 'hsl(var(--primary))' },
  { name: 'Business', value: 15, color: 'hsl(var(--accent))' },
  { name: 'Trial', value: 5, color: 'hsl(var(--warning))' },
];

const metrics = [
  { title: 'LTV Médio', value: 'R$ 1.847', change: '+12%', trend: 'up', icon: TrendingUp },
  { title: 'CAC', value: 'R$ 245', change: '-8%', trend: 'down', icon: Users },
  { title: 'Ticket Médio', value: 'R$ 183', change: '+5%', trend: 'up', icon: BarChart3 },
  { title: 'Churn Rate', value: '2.4%', change: '-0.3%', trend: 'down', icon: Building2 },
];

export default function AnalyticsPage() {
  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold">Analytics</h1>
        <p className="text-muted-foreground">Métricas e análises da plataforma</p>
      </div>

      {/* Key Metrics */}
      <div className="grid gap-4 md:grid-cols-4">
        {metrics.map((metric) => (
          <Card key={metric.title} variant="interactive">
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">{metric.title}</p>
                  <div className="text-2xl font-bold mt-1">{metric.value}</div>
                  <div className="flex items-center gap-1 mt-1">
                    {metric.trend === 'up' ? (
                      <ArrowUpRight className="h-4 w-4 text-green-500" />
                    ) : (
                      <ArrowDownRight className="h-4 w-4 text-green-500" />
                    )}
                    <span className="text-sm text-green-500">{metric.change}</span>
                  </div>
                </div>
                <metric.icon className="h-8 w-8 text-primary opacity-50" />
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Charts Row 1 */}
      <div className="grid gap-6 lg:grid-cols-2">
        {/* Revenue Chart */}
        <Card>
          <CardHeader>
            <CardTitle>Receita Mensal (MRR)</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="h-[300px]">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={revenueData}>
                  <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
                  <XAxis dataKey="month" className="text-xs" />
                  <YAxis className="text-xs" tickFormatter={(v) => `R$${v/1000}k`} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: 'hsl(var(--card))',
                      border: '1px solid hsl(var(--border))',
                      borderRadius: '8px',
                    }}
                    formatter={(value: number) => [`R$ ${value.toLocaleString('pt-BR')}`, 'Receita']}
                  />
                  <Area
                    type="monotone"
                    dataKey="value"
                    stroke="hsl(var(--primary))"
                    fill="hsl(var(--primary))"
                    fillOpacity={0.2}
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        {/* User Growth Chart */}
        <Card>
          <CardHeader>
            <CardTitle>Crescimento de Usuários</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="h-[300px]">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={userGrowth}>
                  <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
                  <XAxis dataKey="month" className="text-xs" />
                  <YAxis className="text-xs" />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: 'hsl(var(--card))',
                      border: '1px solid hsl(var(--border))',
                      borderRadius: '8px',
                    }}
                  />
                  <Bar dataKey="new" name="Novos" fill="hsl(var(--primary))" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="churned" name="Churn" fill="hsl(var(--destructive))" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Charts Row 2 */}
      <div className="grid gap-6 lg:grid-cols-3">
        {/* Plan Distribution */}
        <Card>
          <CardHeader>
            <CardTitle>Distribuição por Plano</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="h-[250px]">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={planDistribution}
                    cx="50%"
                    cy="50%"
                    innerRadius={60}
                    outerRadius={80}
                    paddingAngle={5}
                    dataKey="value"
                  >
                    {planDistribution.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip
                    contentStyle={{
                      backgroundColor: 'hsl(var(--card))',
                      border: '1px solid hsl(var(--border))',
                      borderRadius: '8px',
                    }}
                    formatter={(value: number) => [`${value}%`, 'Participação']}
                  />
                </PieChart>
              </ResponsiveContainer>
            </div>
            <div className="flex flex-wrap justify-center gap-4 mt-4">
              {planDistribution.map((plan) => (
                <div key={plan.name} className="flex items-center gap-2">
                  <div className="w-3 h-3 rounded-full" style={{ backgroundColor: plan.color }} />
                  <span className="text-sm text-muted-foreground">{plan.name}</span>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* Top Modules */}
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>Módulos Mais Usados</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {[
                { name: 'Vendas (PDV)', usage: 92, color: 'bg-primary' },
                { name: 'Financeiro', usage: 78, color: 'bg-accent' },
                { name: 'Estoque', usage: 65, color: 'bg-green-500' },
                { name: 'CRM', usage: 45, color: 'bg-yellow-500' },
                { name: 'RH', usage: 28, color: 'bg-purple-500' },
              ].map((module) => (
                <div key={module.name} className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-medium">{module.name}</span>
                    <span className="text-sm text-muted-foreground">{module.usage}%</span>
                  </div>
                  <div className="h-2 bg-muted rounded-full overflow-hidden">
                    <div
                      className={`h-full ${module.color} rounded-full transition-all duration-500`}
                      style={{ width: `${module.usage}%` }}
                    />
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
