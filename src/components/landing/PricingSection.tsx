import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Check, Sparkles } from "lucide-react";
import { Link } from "react-router-dom";

const plans = [
  {
    name: "Iniciante",
    description: "Para quem está começando",
    price: "Grátis",
    period: "para sempre",
    features: [
      "1 usuário",
      "Dashboard básico",
      "CRM até 100 clientes",
      "Vendas básico",
      "Suporte por e-mail",
    ],
    cta: "Começar Grátis",
    variant: "outline" as const,
    popular: false,
  },
  {
    name: "Profissional",
    description: "Para negócios em crescimento",
    price: "R$ 97",
    period: "/mês",
    features: [
      "Até 5 usuários",
      "Todos os módulos básicos",
      "CRM ilimitado",
      "Estoque e financeiro",
      "Automações básicas",
      "Suporte prioritário",
      "Relatórios avançados",
    ],
    cta: "Começar Teste Grátis",
    variant: "hero" as const,
    popular: true,
  },
  {
    name: "Empresarial",
    description: "Para empresas estabelecidas",
    price: "R$ 297",
    period: "/mês",
    features: [
      "Usuários ilimitados",
      "Todos os módulos",
      "Automações avançadas (n8n)",
      "API completa",
      "Integrações premium",
      "Gerente de sucesso",
      "SLA garantido",
      "Treinamento personalizado",
    ],
    cta: "Falar com Vendas",
    variant: "outline" as const,
    popular: false,
  },
];

export const PricingSection = () => {
  return (
    <section className="py-24 relative" id="precos">
      <div className="container">
        <div className="text-center mb-16">
          <Badge variant="accent" className="mb-4">
            <Sparkles className="h-3.5 w-3.5 mr-1.5" />
            Preços
          </Badge>
          <h2 className="text-3xl sm:text-4xl font-bold mb-4">
            Planos que cabem no seu bolso
          </h2>
          <p className="text-muted-foreground max-w-2xl mx-auto">
            Teste grátis por 14 dias. Cancele quando quiser. 
            Sem fidelidade, sem multas.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-8 max-w-6xl mx-auto">
          {plans.map((plan, index) => (
            <Card 
              key={plan.name}
              variant={plan.popular ? "gradient" : "default"}
              className={`relative ${plan.popular ? "ring-2 ring-accent shadow-accent md:scale-105" : ""} animate-slide-up opacity-0 stagger-${index + 1}`}
            >
              {plan.popular && (
                <div className="absolute -top-3 left-1/2 -translate-x-1/2">
                  <Badge variant="accent">Mais Popular</Badge>
                </div>
              )}
              
              <CardHeader className="text-center pb-8 pt-8">
                <CardTitle className="text-xl">{plan.name}</CardTitle>
                <CardDescription>{plan.description}</CardDescription>
                <div className="mt-4">
                  <span className="text-4xl font-extrabold">{plan.price}</span>
                  <span className="text-muted-foreground">{plan.period}</span>
                </div>
              </CardHeader>
              
              <CardContent className="pb-8">
                <ul className="space-y-3">
                  {plan.features.map((feature) => (
                    <li key={feature} className="flex items-center gap-3">
                      <div className="flex-shrink-0 h-5 w-5 rounded-full bg-accent/20 flex items-center justify-center">
                        <Check className="h-3 w-3 text-accent" />
                      </div>
                      <span className="text-sm">{feature}</span>
                    </li>
                  ))}
                </ul>
              </CardContent>
              
              <CardFooter>
                <Button variant={plan.variant} className="w-full" size="lg" asChild>
                  <Link to="/dashboard">{plan.cta}</Link>
                </Button>
              </CardFooter>
            </Card>
          ))}
        </div>

        <p className="text-center text-sm text-muted-foreground mt-12">
          Precisa de mais? Temos planos personalizados para grandes empresas.{" "}
          <a href="#" className="text-primary hover:underline">
            Fale conosco
          </a>
        </p>
      </div>
    </section>
  );
};
