import { Badge } from "@/components/ui/badge";

interface PaymentStatusBadgeProps {
  status: string;
}

const statusConfig: Record<string, { label: string; variant: "default" | "secondary" | "destructive" | "outline" }> = {
  PENDING: { label: "Pendente", variant: "secondary" },
  RECEIVED: { label: "Recebido", variant: "default" },
  CONFIRMED: { label: "Confirmado", variant: "default" },
  OVERDUE: { label: "Vencido", variant: "destructive" },
  REFUNDED: { label: "Reembolsado", variant: "outline" },
  RECEIVED_IN_CASH: { label: "Recebido em Dinheiro", variant: "default" },
  REFUND_REQUESTED: { label: "Reembolso Solicitado", variant: "outline" },
  REFUND_IN_PROGRESS: { label: "Reembolso em Andamento", variant: "outline" },
  CHARGEBACK_REQUESTED: { label: "Chargeback Solicitado", variant: "destructive" },
  CHARGEBACK_DISPUTE: { label: "Em Disputa", variant: "destructive" },
  AWAITING_CHARGEBACK_REVERSAL: { label: "Aguardando Reversão", variant: "outline" },
  DUNNING_REQUESTED: { label: "Cobrança Solicitada", variant: "secondary" },
  DUNNING_RECEIVED: { label: "Cobrança Recebida", variant: "default" },
  AWAITING_RISK_ANALYSIS: { label: "Análise de Risco", variant: "secondary" },
};

export function PaymentStatusBadge({ status }: PaymentStatusBadgeProps) {
  const config = statusConfig[status] || { label: status, variant: "outline" as const };

  return (
    <Badge variant={config.variant} className="whitespace-nowrap">
      {config.label}
    </Badge>
  );
}
