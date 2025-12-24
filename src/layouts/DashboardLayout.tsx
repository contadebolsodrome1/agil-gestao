import { useEffect } from "react";
import { Outlet, useNavigate } from "react-router-dom";
import { Sidebar } from "@/components/dashboard/Sidebar";
import { TopBar } from "@/components/dashboard/TopBar";
import { useAuthContext } from "@/providers/AuthProvider";
import { Loader2 } from "lucide-react";

export function DashboardLayout() {
  const { user, loading, isSuperAdmin } = useAuthContext();
  const navigate = useNavigate();

  useEffect(() => {
    if (!loading) {
      if (!user) {
        navigate('/auth');
      } else if (isSuperAdmin) {
        // Super admins devem ir para o painel super admin
        navigate('/super-admin');
      }
    }
  }, [user, loading, isSuperAdmin, navigate]);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="flex flex-col items-center gap-4">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
          <p className="text-muted-foreground">Carregando...</p>
        </div>
      </div>
    );
  }

  if (!user || isSuperAdmin) {
    return null;
  }

  return (
    <div className="min-h-screen bg-background">
      <Sidebar />
      
      {/* Main Content */}
      <div className="pl-16 md:pl-64 transition-all duration-300">
        <TopBar />
        
        <main className="p-6">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
