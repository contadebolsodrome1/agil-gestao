import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { PaymentStatusBadge } from "./PaymentStatusBadge";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";
import { ExternalLink } from "lucide-react";
import { Button } from "@/components/ui/button";

interface Payment {
  id: string;
  asaas_id?: string;
  customer_name?: string;
  customer_id?: string;
  description?: string;
  value: number;
  billing_type?: string;
  status: string;
  due_date?: string;
  payment_date?: string;
  invoice_url?: string;
}

interface PaymentsTableProps {
  payments: Payment[];
  isLoading?: boolean;
}

const billingTypeLabels: Record<string, string> = {
  BOLETO: "Boleto",
  CREDIT_CARD: "Cartão de Crédito",
  PIX: "PIX",
  UNDEFINED: "Indefinido",
};

export function PaymentsTable({ payments, isLoading }: PaymentsTableProps) {
  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat('pt-BR', {
      style: 'currency',
      currency: 'BRL'
    }).format(value);
  };

  const formatDate = (dateStr?: string) => {
    if (!dateStr) return "-";
    try {
      return format(new Date(dateStr), "dd/MM/yyyy", { locale: ptBR });
    } catch {
      return dateStr;
    }
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
      </div>
    );
  }

  if (!payments || payments.length === 0) {
    return (
      <div className="text-center py-12 text-muted-foreground">
        Nenhum pagamento encontrado
      </div>
    );
  }

  return (
    <div className="rounded-md border">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Cliente</TableHead>
            <TableHead>Descrição</TableHead>
            <TableHead>Valor</TableHead>
            <TableHead>Tipo</TableHead>
            <TableHead>Status</TableHead>
            <TableHead>Vencimento</TableHead>
            <TableHead>Pagamento</TableHead>
            <TableHead className="w-[50px]"></TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {payments.map((payment) => (
            <TableRow key={payment.id || payment.asaas_id}>
              <TableCell className="font-medium">
                {payment.customer_name || payment.customer_id || "-"}
              </TableCell>
              <TableCell className="max-w-[200px] truncate">
                {payment.description || "-"}
              </TableCell>
              <TableCell className="font-semibold">
                {formatCurrency(payment.value)}
              </TableCell>
              <TableCell>
                {billingTypeLabels[payment.billing_type || ""] || payment.billing_type || "-"}
              </TableCell>
              <TableCell>
                <PaymentStatusBadge status={payment.status} />
              </TableCell>
              <TableCell>{formatDate(payment.due_date)}</TableCell>
              <TableCell>{formatDate(payment.payment_date)}</TableCell>
              <TableCell>
                {payment.invoice_url && (
                  <Button
                    variant="ghost"
                    size="icon"
                    asChild
                  >
                    <a href={payment.invoice_url} target="_blank" rel="noopener noreferrer">
                      <ExternalLink className="h-4 w-4" />
                    </a>
                  </Button>
                )}
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}
