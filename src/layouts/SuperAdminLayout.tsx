import { useEffect } from 'react';
import { Outlet, useNavigate } from 'react-router-dom';
import { SuperAdminSidebar } from '@/components/super-admin/SuperAdminSidebar';
import { SuperAdminTopBar } from '@/components/super-admin/SuperAdminTopBar';
import { useAuthContext } from '@/providers/AuthProvider';
import { Loader2 } from 'lucide-react';

export function SuperAdminLayout() {
  const { user, isSuperAdmin, loading } = useAuthContext();
  const navigate = useNavigate();

  useEffect(() => {
    if (!loading) {
      if (!user) {
        navigate('/auth');
      } else if (!isSuperAdmin) {
        navigate('/dashboard');
      }
    }
  }, [user, isSuperAdmin, loading, navigate]);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="flex flex-col items-center gap-4">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
          <p className="text-muted-foreground">Verificando permissões...</p>
        </div>
      </div>
    );
  }

  if (!user || !isSuperAdmin) {
    return null;
  }

  return (
    <div className="min-h-screen flex w-full bg-background">
      <SuperAdminSidebar />
      <div className="flex-1 flex flex-col">
        <SuperAdminTopBar />
        <main className="flex-1 p-6 overflow-auto">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
