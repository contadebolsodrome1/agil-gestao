import { useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  Building2,
  Users,
  CreditCard,
  Settings,
  BarChart3,
  ScrollText,
  ChevronLeft,
  ChevronRight,
  LogOut,
  Shield,
  Plug,
  Wallet,
  Layers,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';

const menuItems = [
  { icon: LayoutDashboard, label: 'Dashboard', path: '/super-admin' },
  { icon: Building2, label: 'Empresas', path: '/super-admin/tenants' },
  { icon: Users, label: 'Usuários', path: '/super-admin/users' },
  { icon: Layers, label: 'Módulos', path: '/super-admin/modules' },
  { icon: CreditCard, label: 'Assinaturas', path: '/super-admin/subscriptions' },
  { icon: Wallet, label: 'Financeiro', path: '/super-admin/financeiro' },
  { icon: Plug, label: 'Integrações', path: '/super-admin/integrations' },
  { icon: BarChart3, label: 'Analytics', path: '/super-admin/analytics' },
  { icon: ScrollText, label: 'Logs', path: '/super-admin/logs' },
];

const bottomItems = [
  { icon: Settings, label: 'Configurações', path: '/super-admin/settings' },
];

export function SuperAdminSidebar() {
  const [collapsed, setCollapsed] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();

  const handleLogout = () => {
    // Limpar storage antes do signOut para garantir logout completo
    const supabaseKey = 'sb-ctfrnaajdzaoghkhvomg-auth-token';
    localStorage.removeItem(supabaseKey);
    sessionStorage.clear();
    
    supabase.auth.signOut();
    toast.success('Logout realizado com sucesso!');
    window.location.href = '/auth';
  };

  const isActive = (path: string) => {
    if (path === '/super-admin') {
      return location.pathname === '/super-admin';
    }
    return location.pathname.startsWith(path);
  };

  return (
    <aside
      className={cn(
        'h-screen bg-card border-r border-border flex flex-col transition-all duration-300 sticky top-0',
        collapsed ? 'w-16' : 'w-64'
      )}
    >
      {/* Header */}
      <div className="h-16 flex items-center justify-between px-4 border-b border-border">
        {!collapsed && (
          <div className="flex items-center gap-2">
            <Shield className="h-6 w-6 text-destructive" />
            <span className="font-bold text-lg">Super Admin</span>
          </div>
        )}
        <button
          onClick={() => setCollapsed(!collapsed)}
          className="p-1.5 rounded-lg hover:bg-muted transition-colors"
        >
          {collapsed ? (
            <ChevronRight className="h-5 w-5" />
          ) : (
            <ChevronLeft className="h-5 w-5" />
          )}
        </button>
      </div>

      {/* Navigation */}
      <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
        {menuItems.map((item) => (
          <button
            key={item.path}
            onClick={() => navigate(item.path)}
            className={cn(
              'w-full flex items-center gap-3 px-3 py-2.5 rounded-lg transition-all duration-200',
              isActive(item.path)
                ? 'bg-destructive/10 text-destructive font-medium'
                : 'text-muted-foreground hover:bg-muted hover:text-foreground'
            )}
          >
            <item.icon className="h-5 w-5 flex-shrink-0" />
            {!collapsed && <span>{item.label}</span>}
          </button>
        ))}
      </nav>

      {/* Bottom Section */}
      <div className="p-3 border-t border-border space-y-1">
        {bottomItems.map((item) => (
          <button
            key={item.path}
            onClick={() => navigate(item.path)}
            className={cn(
              'w-full flex items-center gap-3 px-3 py-2.5 rounded-lg transition-all duration-200',
              isActive(item.path)
                ? 'bg-destructive/10 text-destructive font-medium'
                : 'text-muted-foreground hover:bg-muted hover:text-foreground'
            )}
          >
            <item.icon className="h-5 w-5 flex-shrink-0" />
            {!collapsed && <span>{item.label}</span>}
          </button>
        ))}
        <button
          onClick={handleLogout}
          className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-muted-foreground hover:bg-destructive/10 hover:text-destructive transition-all duration-200"
        >
          <LogOut className="h-5 w-5 flex-shrink-0" />
          {!collapsed && <span>Sair</span>}
        </button>
      </div>
    </aside>
  );
}
