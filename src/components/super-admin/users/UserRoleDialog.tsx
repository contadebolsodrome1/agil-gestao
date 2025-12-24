import { useState } from 'react';
import { Loader2, Shield, ShieldCheck, User, Briefcase } from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Label } from '@/components/ui/label';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import type { UserWithDetails } from './UsersTable';

interface UserRoleDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  user: UserWithDetails | null;
  onSuccess: () => void;
}

const roles = [
  { value: 'user', label: 'Usuário', description: 'Acesso básico ao sistema', icon: User },
  { value: 'manager', label: 'Gerente', description: 'Gerencia equipes e relatórios', icon: Briefcase },
  { value: 'admin', label: 'Admin', description: 'Administra configurações do tenant', icon: Shield },
  { value: 'super_admin', label: 'Super Admin', description: 'Acesso total ao sistema', icon: ShieldCheck },
];

export function UserRoleDialog({ open, onOpenChange, user, onSuccess }: UserRoleDialogProps) {
  const [loading, setLoading] = useState(false);
  const [selectedRole, setSelectedRole] = useState<string>('');

  // Set initial role when dialog opens
  useState(() => {
    if (user && user.roles.length > 0) {
      setSelectedRole(user.roles[0]);
    } else {
      setSelectedRole('user');
    }
  });

  const handleSave = async () => {
    if (!user) return;
    
    setLoading(true);
    try {
      const response = await supabase.functions.invoke('admin-update-user', {
        body: {
          user_id: user.id,
          action: 'update_role',
          role: selectedRole,
        },
      });

      if (response.error) {
        throw new Error(response.error.message);
      }

      if (response.data?.error) {
        throw new Error(response.data.error);
      }

      toast.success('Cargo atualizado com sucesso!');
      onOpenChange(false);
      onSuccess();
    } catch (error: any) {
      console.error('Error updating role:', error);
      toast.error(error.message || 'Erro ao atualizar cargo');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Alterar Cargo</DialogTitle>
          <DialogDescription>
            Selecione o novo cargo para {user?.full_name || user?.email}
          </DialogDescription>
        </DialogHeader>

        <RadioGroup
          value={selectedRole || (user?.roles[0] || 'user')}
          onValueChange={setSelectedRole}
          className="space-y-3"
        >
          {roles.map((role) => (
            <div
              key={role.value}
              className="flex items-center space-x-3 rounded-lg border p-4 cursor-pointer hover:bg-muted/50 transition-colors"
            >
              <RadioGroupItem value={role.value} id={role.value} />
              <Label htmlFor={role.value} className="flex-1 cursor-pointer">
                <div className="flex items-center gap-2">
                  <role.icon className="h-4 w-4 text-primary" />
                  <span className="font-medium">{role.label}</span>
                </div>
                <p className="text-sm text-muted-foreground mt-1">
                  {role.description}
                </p>
              </Label>
            </div>
          ))}
        </RadioGroup>

        <div className="flex justify-end gap-2 pt-4">
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancelar
          </Button>
          <Button onClick={handleSave} disabled={loading}>
            {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            Salvar
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
