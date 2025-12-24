import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { AlertTriangle, Package, Calendar, CreditCard } from "lucide-react";

const alerts = [
  {
    id: 1,
    icon: Package,
    type: "warning",
    title: "Estoque Baixo",
    message: "5 produtos abaixo do mínimo",
    action: "Ver produtos",
  },
  {
    id: 2,
    icon: CreditCard,
    type: "error",
    title: "Contas Vencidas",
    message: "3 contas vencem hoje",
    action: "Ver contas",
  },
  {
    id: 3,
    icon: Calendar,
    type: "info",
    title: "Compromissos",
    message: "2 reuniões agendadas",
    action: "Ver agenda",
  },
];

const typeConfig = {
  warning: { 
    badge: "warning" as const, 
    bg: "bg-warning/10", 
    text: "text-warning" 
  },
  error: { 
    badge: "destructive" as const, 
    bg: "bg-destructive/10", 
    text: "text-destructive" 
  },
  info: { 
    badge: "accent" as const, 
    bg: "bg-accent/10", 
    text: "text-accent" 
  },
};

export const Alerts = () => {
  return (
    <Card variant="gradient">
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle className="text-lg">Alertas</CardTitle>
          <Badge variant="muted">{alerts.length}</Badge>
        </div>
      </CardHeader>
      <CardContent>
        <div className="space-y-3">
          {alerts.map((alert) => {
            const config = typeConfig[alert.type as keyof typeof typeConfig];
            return (
              <div
                key={alert.id}
                className="flex items-start gap-3 p-3 rounded-lg bg-muted/30 hover:bg-muted/50 transition-colors cursor-pointer group"
              >
                <div className={`p-2 rounded-lg ${config.bg}`}>
                  <alert.icon className={`h-4 w-4 ${config.text}`} />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="font-medium text-sm">{alert.title}</p>
                  <p className="text-xs text-muted-foreground">{alert.message}</p>
                </div>
                <span className="text-xs text-primary font-medium opacity-0 group-hover:opacity-100 transition-opacity">
                  {alert.action} →
                </span>
              </div>
            );
          })}
        </div>
      </CardContent>
    </Card>
  );
};
