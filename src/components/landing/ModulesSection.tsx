import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { 
  Users, 
  ShoppingCart, 
  Package, 
  Wallet, 
  UserCog, 
  Briefcase,
  Zap,
  BookOpen,
  Store,
  ArrowRight
} from "lucide-react";

const modules = [
  {
    icon: Users,
    title: "CRM",
    description: "Gestão completa de clientes, funil de vendas e integração com WhatsApp",
    badge: "Popular",
    color: "text-primary",
    bgColor: "bg-primary/10",
  },
  {
    icon: ShoppingCart,
    title: "Vendas & PDV",
    description: "Ponto de venda intuitivo, pedidos, comandas e emissão de notas fiscais",
    badge: null,
    color: "text-accent",
    bgColor: "bg-accent/10",
  },
  {
    icon: Package,
    title: "Estoque",
    description: "Controle de produtos, alertas de estoque mínimo e gestão de fornecedores",
    badge: null,
    color: "text-warning",
    bgColor: "bg-warning/10",
  },
  {
    icon: Wallet,
    title: "Financeiro",
    description: "Contas a pagar/receber, fluxo de caixa, DRE e conciliação bancária",
    badge: "Essencial",
    color: "text-success",
    bgColor: "bg-success/10",
  },
  {
    icon: UserCog,
    title: "RH",
    description: "Colaboradores, controle de ponto, férias e folha de pagamento",
    badge: null,
    color: "text-purple-500",
    bgColor: "bg-purple-500/10",
  },
  {
    icon: Briefcase,
    title: "Comercial",
    description: "Oportunidades, propostas, contratos e metas de vendedores",
    badge: null,
    color: "text-blue-500",
    bgColor: "bg-blue-500/10",
  },
  {
    icon: Zap,
    title: "Automações",
    description: "Integração com n8n para automações avançadas de processos",
    badge: "Novo",
    color: "text-amber-500",
    bgColor: "bg-amber-500/10",
  },
  {
    icon: BookOpen,
    title: "Guias",
    description: "Central de conhecimento, tutoriais e assistente virtual",
    badge: null,
    color: "text-teal-500",
    bgColor: "bg-teal-500/10",
  },
  {
    icon: Store,
    title: "Marketplace",
    description: "Domínios, e-mails, logos e sites com integração Hostinger",
    badge: "Em breve",
    color: "text-rose-500",
    bgColor: "bg-rose-500/10",
  },
];

export const ModulesSection = () => {
  return (
    <section className="py-24 relative" id="modulos">
      <div className="absolute inset-0 bg-gradient-to-b from-transparent via-muted/30 to-transparent" />
      
      <div className="container relative z-10">
        <div className="text-center mb-16">
          <Badge variant="muted" className="mb-4">Módulos</Badge>
          <h2 className="text-3xl sm:text-4xl font-bold mb-4">
            Tudo que seu negócio precisa
          </h2>
          <p className="text-muted-foreground max-w-2xl mx-auto">
            Escolha apenas os módulos que fazem sentido para sua empresa. 
            Sem pacotes fechados, sem surpresas.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {modules.map((module, index) => (
            <Card 
              key={module.title} 
              variant="interactive"
              className={`group animate-slide-up opacity-0 stagger-${index + 1}`}
            >
              <CardHeader>
                <div className="flex items-start justify-between mb-4">
                  <div className={`p-3 rounded-xl ${module.bgColor} transition-transform group-hover:scale-110`}>
                    <module.icon className={`h-6 w-6 ${module.color}`} />
                  </div>
                  {module.badge && (
                    <Badge variant={module.badge === "Popular" ? "accent" : module.badge === "Novo" ? "success" : "muted"}>
                      {module.badge}
                    </Badge>
                  )}
                </div>
                <CardTitle className="flex items-center gap-2">
                  {module.title}
                  <ArrowRight className="h-4 w-4 opacity-0 -translate-x-2 group-hover:opacity-100 group-hover:translate-x-0 transition-all text-muted-foreground" />
                </CardTitle>
              </CardHeader>
              <CardContent>
                <CardDescription className="text-sm leading-relaxed">
                  {module.description}
                </CardDescription>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    </section>
  );
};
