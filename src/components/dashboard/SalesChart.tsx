import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from "recharts";

const data = [
  { name: "Jan", vendas: 4000, meta: 4500 },
  { name: "Fev", vendas: 3000, meta: 4500 },
  { name: "Mar", vendas: 5000, meta: 4500 },
  { name: "Abr", vendas: 4500, meta: 5000 },
  { name: "Mai", vendas: 6000, meta: 5000 },
  { name: "Jun", vendas: 5500, meta: 5500 },
  { name: "Jul", vendas: 7000, meta: 6000 },
];

export const SalesChart = () => {
  return (
    <Card variant="gradient">
      <CardHeader>
        <CardTitle className="text-lg">Vendas x Meta</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="h-[300px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={data} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
              <defs>
                <linearGradient id="colorVendas" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="hsl(168, 70%, 42%)" stopOpacity={0.3} />
                  <stop offset="95%" stopColor="hsl(168, 70%, 42%)" stopOpacity={0} />
                </linearGradient>
                <linearGradient id="colorMeta" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="hsl(220, 70%, 45%)" stopOpacity={0.3} />
                  <stop offset="95%" stopColor="hsl(220, 70%, 45%)" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
              <XAxis 
                dataKey="name" 
                stroke="hsl(var(--muted-foreground))" 
                fontSize={12}
                tickLine={false}
                axisLine={false}
              />
              <YAxis 
                stroke="hsl(var(--muted-foreground))" 
                fontSize={12}
                tickLine={false}
                axisLine={false}
                tickFormatter={(value) => `${value / 1000}k`}
              />
              <Tooltip
                contentStyle={{
                  backgroundColor: "hsl(var(--card))",
                  border: "1px solid hsl(var(--border))",
                  borderRadius: "8px",
                  boxShadow: "0 4px 6px -1px rgba(0, 0, 0, 0.1)",
                }}
                labelStyle={{ color: "hsl(var(--foreground))", fontWeight: 600 }}
                formatter={(value: number) => [`R$ ${value.toLocaleString("pt-BR")}`, ""]}
              />
              <Area
                type="monotone"
                dataKey="meta"
                stroke="hsl(220, 70%, 45%)"
                strokeWidth={2}
                fillOpacity={1}
                fill="url(#colorMeta)"
                name="Meta"
              />
              <Area
                type="monotone"
                dataKey="vendas"
                stroke="hsl(168, 70%, 42%)"
                strokeWidth={2}
                fillOpacity={1}
                fill="url(#colorVendas)"
                name="Vendas"
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
        <div className="flex items-center justify-center gap-6 mt-4">
          <div className="flex items-center gap-2">
            <div className="h-3 w-3 rounded-full bg-accent" />
            <span className="text-sm text-muted-foreground">Vendas</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="h-3 w-3 rounded-full bg-primary" />
            <span className="text-sm text-muted-foreground">Meta</span>
          </div>
        </div>
      </CardContent>
    </Card>
  );
};
