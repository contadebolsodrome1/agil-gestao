import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

const recentSales = [
  {
    id: 1,
    customer: "Maria Santos",
    email: "maria@email.com",
    amount: "R$ 1.250,00",
    status: "completed",
    date: "Há 2 min",
  },
  {
    id: 2,
    customer: "Carlos Oliveira",
    email: "carlos@email.com",
    amount: "R$ 890,00",
    status: "pending",
    date: "Há 15 min",
  },
  {
    id: 3,
    customer: "Ana Rodrigues",
    email: "ana@email.com",
    amount: "R$ 2.100,00",
    status: "completed",
    date: "Há 1 hora",
  },
  {
    id: 4,
    customer: "Pedro Costa",
    email: "pedro@email.com",
    amount: "R$ 450,00",
    status: "completed",
    date: "Há 2 horas",
  },
  {
    id: 5,
    customer: "Lucia Ferreira",
    email: "lucia@email.com",
    amount: "R$ 3.200,00",
    status: "pending",
    date: "Há 3 horas",
  },
];

const statusConfig = {
  completed: { label: "Pago", variant: "success" as const },
  pending: { label: "Pendente", variant: "warning" as const },
};

export const RecentSales = () => {
  return (
    <Card variant="gradient">
      <CardHeader>
        <CardTitle className="text-lg">Vendas Recentes</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
          {recentSales.map((sale) => (
            <div
              key={sale.id}
              className="flex items-center justify-between py-3 border-b border-border/50 last:border-0"
            >
              <div className="flex items-center gap-3">
                <div className="h-10 w-10 rounded-full bg-gradient-primary flex items-center justify-center text-primary-foreground font-semibold text-sm">
                  {sale.customer.charAt(0)}
                </div>
                <div>
                  <p className="font-medium text-sm">{sale.customer}</p>
                  <p className="text-xs text-muted-foreground">{sale.email}</p>
                </div>
              </div>
              <div className="text-right">
                <p className="font-semibold text-sm">{sale.amount}</p>
                <div className="flex items-center gap-2 justify-end mt-1">
                  <Badge variant={statusConfig[sale.status as keyof typeof statusConfig].variant}>
                    {statusConfig[sale.status as keyof typeof statusConfig].label}
                  </Badge>
                  <span className="text-xs text-muted-foreground">{sale.date}</span>
                </div>
              </div>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
};
