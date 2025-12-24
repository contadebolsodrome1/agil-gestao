import { Mail, MoreVertical, Shield, ShieldCheck, Boxes } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';

export interface UserWithDetails {
  id: string;
  email: string;
  full_name: string | null;
  phone: string | null;
  created_at: string;
  roles: string[];
  tenant_name?: string;
  tenant_id?: string;
  modules?: { id: string; name: string }[];
  is_banned?: boolean;
}

interface UsersTableProps {
  users: UserWithDetails[];
  loading: boolean;
  onViewProfile: (user: UserWithDetails) => void;
  onEditUser: (user: UserWithDetails) => void;
  onEditRole: (user: UserWithDetails) => void;
  onEditModules: (user: UserWithDetails) => void;
  onResetPassword: (user: UserWithDetails) => void;
  onToggleBan: (user: UserWithDetails) => void;
}

export function UsersTable({
  users,
  loading,
  onViewProfile,
  onEditUser,
  onEditRole,
  onEditModules,
  onResetPassword,
  onToggleBan,
}: UsersTableProps) {
  const getRoleBadge = (role: string) => {
    switch (role) {
      case 'super_admin':
        return <Badge variant="destructive" className="gap-1"><ShieldCheck className="h-3 w-3" />Super Admin</Badge>;
      case 'admin':
        return <Badge variant="accent" className="gap-1"><Shield className="h-3 w-3" />Admin</Badge>;
      case 'manager':
        return <Badge variant="warning">Gerente</Badge>;
      default:
        return <Badge variant="muted">Usuário</Badge>;
    }
  };

  if (loading) {
    return (
      <div className="text-center py-8 text-muted-foreground">
        Carregando usuários...
      </div>
    );
  }

  if (users.length === 0) {
    return (
      <div className="text-center py-8 text-muted-foreground">
        Nenhum usuário encontrado
      </div>
    );
  }

  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>Usuário</TableHead>
          <TableHead>E-mail</TableHead>
          <TableHead>Empresa</TableHead>
          <TableHead>Cargo</TableHead>
          <TableHead>Módulos</TableHead>
          <TableHead>Cadastro</TableHead>
          <TableHead className="w-10"></TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {users.map((user) => (
          <TableRow key={user.id} className={user.is_banned ? 'opacity-50' : ''}>
            <TableCell>
              <div className="flex items-center gap-3">
                <Avatar className="h-9 w-9">
                  <AvatarFallback className="bg-primary/10 text-primary">
                    {user.full_name?.charAt(0) || user.email?.charAt(0)?.toUpperCase() || '?'}
                  </AvatarFallback>
                </Avatar>
                <div>
                  <span className="font-medium">{user.full_name || 'Sem nome'}</span>
                  {user.is_banned && (
                    <Badge variant="destructive" className="ml-2 text-xs">Bloqueado</Badge>
                  )}
                </div>
              </div>
            </TableCell>
            <TableCell className="text-muted-foreground">
              <div className="flex items-center gap-2">
                <Mail className="h-4 w-4" />
                {user.email}
              </div>
            </TableCell>
            <TableCell className="text-muted-foreground">
              {user.tenant_name || '—'}
            </TableCell>
            <TableCell>
              <div className="flex items-center gap-1 flex-wrap">
                {user.roles.length > 0 ? (
                  user.roles.map((role) => (
                    <span key={role}>{getRoleBadge(role)}</span>
                  ))
                ) : (
                  getRoleBadge('user')
                )}
              </div>
            </TableCell>
            <TableCell>
              {user.modules && user.modules.length > 0 ? (
                <div className="flex items-center gap-1">
                  <Boxes className="h-4 w-4 text-muted-foreground" />
                  <span className="text-sm">{user.modules.length}</span>
                </div>
              ) : (
                <span className="text-muted-foreground">—</span>
              )}
            </TableCell>
            <TableCell className="text-muted-foreground">
              {new Date(user.created_at).toLocaleDateString('pt-BR')}
            </TableCell>
            <TableCell>
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="ghost" size="icon">
                    <MoreVertical className="h-4 w-4" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end">
                  <DropdownMenuItem onClick={() => onViewProfile(user)}>
                    Ver Perfil
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={() => onEditUser(user)}>
                    Editar
                  </DropdownMenuItem>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem onClick={() => onEditRole(user)}>
                    Alterar Cargo
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={() => onEditModules(user)}>
                    Configurar Módulos
                  </DropdownMenuItem>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem onClick={() => onResetPassword(user)}>
                    Resetar Senha
                  </DropdownMenuItem>
                  <DropdownMenuItem 
                    onClick={() => onToggleBan(user)}
                    className={user.is_banned ? 'text-green-600' : 'text-destructive'}
                  >
                    {user.is_banned ? 'Desbloquear' : 'Bloquear'}
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}
