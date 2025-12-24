import { Logo } from "@/components/Logo";
import { Link } from "react-router-dom";

const footerLinks = {
  Produto: [
    { label: "Funcionalidades", href: "#" },
    { label: "Preços", href: "#precos" },
    { label: "Integrações", href: "#" },
    { label: "Atualizações", href: "#" },
  ],
  Empresa: [
    { label: "Sobre", href: "#" },
    { label: "Blog", href: "#" },
    { label: "Carreiras", href: "#" },
    { label: "Parceiros", href: "#" },
  ],
  Recursos: [
    { label: "Central de Ajuda", href: "#" },
    { label: "Documentação", href: "#" },
    { label: "Comunidade", href: "#" },
    { label: "Status", href: "#" },
  ],
  Legal: [
    { label: "Privacidade", href: "#" },
    { label: "Termos", href: "#" },
    { label: "Segurança", href: "#" },
  ],
};

export const Footer = () => {
  return (
    <footer className="bg-sidebar text-sidebar-foreground py-16">
      <div className="container">
        <div className="grid grid-cols-2 md:grid-cols-5 gap-8 mb-12">
          {/* Brand */}
          <div className="col-span-2 md:col-span-1">
            <Logo variant="light" size="md" />
            <p className="mt-4 text-sm text-sidebar-foreground/70 max-w-xs">
              A plataforma de gestão empresarial que cresce com o seu negócio.
            </p>
          </div>

          {/* Links */}
          {Object.entries(footerLinks).map(([category, links]) => (
            <div key={category}>
              <h4 className="font-semibold mb-4 text-sidebar-foreground">{category}</h4>
              <ul className="space-y-3">
                {links.map((link) => (
                  <li key={link.label}>
                    <Link
                      to={link.href}
                      className="text-sm text-sidebar-foreground/70 hover:text-sidebar-primary transition-colors"
                    >
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        <hr className="border-sidebar-border mb-8" />

        <div className="flex flex-col md:flex-row justify-between items-center gap-4">
          <p className="text-sm text-sidebar-foreground/60">
            © {new Date().getFullYear()} IMPULSO. Todos os direitos reservados.
          </p>
          <div className="flex items-center gap-6">
            <span className="text-sm text-sidebar-foreground/60">
              Feito com ❤️ no Brasil
            </span>
          </div>
        </div>
      </div>
    </footer>
  );
};
