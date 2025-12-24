import { Button, ButtonProps } from '@/components/ui/button';
import { useAuth } from '@/hooks/useAuth';
import { toast } from 'sonner';
import { LogOut } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

interface LogoutButtonProps extends Omit<ButtonProps, 'onClick'> {
  onSuccess?: () => void;
  showIcon?: boolean;
  children?: React.ReactNode;
}

export function LogoutButton({ 
  onSuccess, 
  showIcon = true, 
  children,
  ...props 
}: LogoutButtonProps) {
  const { signOut, loading } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    // Limpar storage antes do signOut para garantir logout completo
    const supabaseKey = 'sb-ctfrnaajdzaoghkhvomg-auth-token';
    localStorage.removeItem(supabaseKey);
    sessionStorage.clear();
    
    signOut();
    toast.success('Logout realizado com sucesso!');
    onSuccess?.();
    window.location.href = '/auth';
  };

  return (
    <Button onClick={handleLogout} disabled={loading} {...props}>
      {showIcon && <LogOut className="h-4 w-4 mr-2" />}
      {children || 'Sair'}
    </Button>
  );
}
