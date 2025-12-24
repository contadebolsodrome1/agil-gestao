import { StatsCard } from "@/components/dashboard/StatsCard";
import { RecentSales } from "@/components/dashboard/RecentSales";
import { QuickActions } from "@/components/dashboard/QuickActions";
import { SalesChart } from "@/components/dashboard/SalesChart";
import { Alerts } from "@/components/dashboard/Alerts";
import { 
  DollarSign, 
  ShoppingCart, 
  Users, 
  TrendingUp
} from "lucide-react";

export default function DashboardHome() {
  return (
    <>
      {/* Welcome */}
      <div className="mb-8">
        <h1 className="text-2xl md:text-3xl font-bold mb-2">
          Bom dia, João! 👋
        </h1>
        <p className="text-muted-foreground">
          Aqui está o resumo do seu negócio hoje
        </p>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 md:gap-6 mb-8">
        <StatsCard
          title="Faturamento do Mês"
          value="R$ 45.231"
          change="+20.1%"
          changeType="positive"
          icon={DollarSign}
          iconColor="text-success"
          iconBg="bg-success/10"
        />
        <StatsCard
          title="Vendas"
          value="126"
          change="+12.5%"
          changeType="positive"
          icon={ShoppingCart}
          iconColor="text-accent"
          iconBg="bg-accent/10"
        />
        <StatsCard
          title="Novos Clientes"
          value="48"
          change="+8.2%"
          changeType="positive"
          icon={Users}
          iconColor="text-primary"
          iconBg="bg-primary/10"
        />
        <StatsCard
          title="Ticket Médio"
          value="R$ 358"
          change="-3.1%"
          changeType="negative"
          icon={TrendingUp}
          iconColor="text-warning"
          iconBg="bg-warning/10"
        />
      </div>

      {/* Charts and Lists */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-8">
        <div className="lg:col-span-2">
          <SalesChart />
        </div>
        <div>
          <QuickActions />
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <RecentSales />
        <Alerts />
      </div>
    </>
  );
}
