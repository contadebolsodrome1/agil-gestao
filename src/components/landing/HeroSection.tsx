import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ArrowRight, Play, Sparkles } from "lucide-react";
import { Link } from "react-router-dom";

export const HeroSection = () => {
  return (
    <section className="relative min-h-[90vh] flex items-center overflow-hidden">
      {/* Background effects */}
      <div className="absolute inset-0 bg-gradient-to-br from-primary/5 via-transparent to-accent/5" />
      <div className="absolute top-20 left-10 w-72 h-72 bg-primary/10 rounded-full blur-3xl animate-float" />
      <div className="absolute bottom-20 right-10 w-96 h-96 bg-accent/10 rounded-full blur-3xl animate-float stagger-2" />
      
      {/* Grid pattern */}
      <div className="absolute inset-0 bg-[linear-gradient(to_right,hsl(var(--border)/0.3)_1px,transparent_1px),linear-gradient(to_bottom,hsl(var(--border)/0.3)_1px,transparent_1px)] bg-[size:4rem_4rem]" />
      
      <div className="container relative z-10 py-20">
        <div className="max-w-4xl mx-auto text-center">
          {/* Badge */}
          <div className="animate-slide-up opacity-0 stagger-1">
            <Badge variant="accent" className="mb-6 py-1.5 px-4">
              <Sparkles className="h-3.5 w-3.5 mr-1.5" />
              Novo: Automações com IA
            </Badge>
          </div>

          {/* Headline */}
          <h1 className="text-4xl sm:text-5xl md:text-6xl lg:text-7xl font-extrabold leading-tight mb-6 animate-slide-up opacity-0 stagger-2">
            Gestão empresarial
            <span className="block text-gradient">simplificada</span>
          </h1>

          {/* Subheadline */}
          <p className="text-lg sm:text-xl text-muted-foreground max-w-2xl mx-auto mb-8 animate-slide-up opacity-0 stagger-3">
            A plataforma completa para pequenas e médias empresas brasileiras. 
            CRM, vendas, estoque, financeiro e muito mais — 
            <span className="text-foreground font-medium"> pague apenas o que usar.</span>
          </p>

          {/* CTA Buttons */}
          <div className="flex flex-col sm:flex-row gap-4 justify-center mb-12 animate-slide-up opacity-0 stagger-4">
            <Button variant="hero" size="xl" asChild>
              <Link to="/dashboard">
                Começar Grátis
                <ArrowRight className="h-5 w-5" />
              </Link>
            </Button>
            <Button variant="hero-outline" size="xl">
              <Play className="h-5 w-5" />
              Ver Demonstração
            </Button>
          </div>

          {/* Social proof */}
          <div className="animate-slide-up opacity-0 stagger-5">
            <p className="text-sm text-muted-foreground mb-4">
              Mais de 2.500 empresas já confiam no IMPULSO
            </p>
            <div className="flex items-center justify-center gap-8 opacity-60">
              {["Varejo", "Restaurantes", "Serviços", "E-commerce"].map((sector) => (
                <span key={sector} className="text-sm font-medium text-muted-foreground">
                  {sector}
                </span>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
