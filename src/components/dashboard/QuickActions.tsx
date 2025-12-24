import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { 
  Plus, 
  UserPlus, 
  FileText, 
  Package, 
  Receipt,
  ArrowRight 
} from "lucide-react";

const actions = [
  {
    icon: Plus,
    label: "Nova Venda",
    description: "Registrar venda ou pedido",
    color: "bg-accent/10 text-accent hover:bg-accent hover:text-accent-foreground",
  },
  {
    icon: UserPlus,
    label: "Novo Cliente",
    description: "Adicionar ao CRM",
    color: "bg-primary/10 text-primary hover:bg-primary hover:text-primary-foreground",
  },
  {
    icon: Package,
    label: "Entrada Estoque",
    description: "Registrar produtos",
    color: "bg-warning/10 text-warning hover:bg-warning hover:text-warning-foreground",
  },
  {
    icon: Receipt,
    label: "Conta a Pagar",
    description: "Nova despesa",
    color: "bg-destructive/10 text-destructive hover:bg-destructive hover:text-destructive-foreground",
  },
];

export const QuickActions = () => {
  return (
    <Card variant="gradient">
      <CardHeader>
        <CardTitle className="text-lg">Ações Rápidas</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="grid grid-cols-2 gap-3">
          {actions.map((action) => (
            <button
              key={action.label}
              className={`flex flex-col items-center justify-center p-4 rounded-xl transition-all duration-200 group ${action.color}`}
            >
              <action.icon className="h-6 w-6 mb-2" />
              <span className="font-medium text-sm">{action.label}</span>
              <span className="text-xs opacity-70 mt-0.5">{action.description}</span>
            </button>
          ))}
        </div>
      </CardContent>
    </Card>
  );
};
