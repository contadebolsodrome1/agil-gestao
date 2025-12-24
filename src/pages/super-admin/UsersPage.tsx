import { useState, useEffect, useCallback } from 'react';
import { Users, Search, Filter, Plus, ShieldCheck } from 'lucide-react';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import {
  UsersTable,
  UserFormDialog,
  UserRoleDialog,
  UserModulesDialog,
  type UserWithDetails,
} from '@/components/super-admin/users';

export default function UsersPage() {
  const [users, setUsers] = useState<UserWithDetails[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [activeTab, setActiveTab] = useState('geral');

  // Dialog states
  const [formDialogOpen, setFormDialogOpen] = useState(false);
  const [roleDialogOpen, setRoleDialogOpen] = useState(false);
  const [modulesDialogOpen, setModulesDialogOpen] = useState(false);
  const [selectedUser, setSelectedUser] = useState<UserWithDetails | null>(null);

  const fetchUsers = useCallback(async () => {
    setLoading(true);
    try {
      // Fetch profiles
      const { data: profiles, error: profilesError } = await supabase
        .from('profiles')
        .select('id, full_name, phone, created_at')
        .order('created_at', { ascending: false });

      if (profilesError) throw profilesError;

      // Fetch all user roles
      const { data: userRoles, error: rolesError } = await supabase
        .from('user_roles')
        .select('user_id, role');

      if (rolesError) throw rolesError;

      // Fetch tenant_users with tenant names
      const { data: tenantUsers, error: tenantError } = await supabase
        .from('tenant_users')
        .select('user_id, tenant_id, tenants(name)');

      if (tenantError) throw tenantError;

      // Fetch user_modules
      const { data: userModules, error: modulesError } = await supabase
        .from('user_modules')
        .select('user_id, module_id, modules(id, name)');

      if (modulesError) throw modulesError;

      // Build user data map
      const rolesMap = new Map<string, string[]>();
      userRoles?.forEach(ur => {
        const existing = rolesMap.get(ur.user_id) || [];
        existing.push(ur.role);
        rolesMap.set(ur.user_id, existing);
      });

      const tenantsMap = new Map<string, { name: string; id: string }>();
      tenantUsers?.forEach(tu => {
        if (tu.tenants && typeof tu.tenants === 'object' && 'name' in tu.tenants) {
          tenantsMap.set(tu.user_id, {
            name: tu.tenants.name as string,
            id: tu.tenant_id,
          });
        }
      });

      const modulesMap = new Map<string, { id: string; name: string }[]>();
      userModules?.forEach(um => {
        if (um.modules && typeof um.modules === 'object' && 'id' in um.modules) {
          const existing = modulesMap.get(um.user_id) || [];
          existing.push({
            id: um.modules.id as string,
            name: um.modules.name as string,
          });
          modulesMap.set(um.user_id, existing);
        }
      });

      // Combine data
      const usersData: UserWithDetails[] = (profiles || []).map(p => ({
        id: p.id,
        email: '', // We don't have access to auth.users email from client
        full_name: p.full_name,
        phone: p.phone,
        created_at: p.created_at,
        roles: rolesMap.get(p.id) || [],
        tenant_name: tenantsMap.get(p.id)?.name,
        tenant_id: tenantsMap.get(p.id)?.id,
        modules: modulesMap.get(p.id) || [],
      }));

      setUsers(usersData);
    } catch (error) {
      console.error('Error fetching users:', error);
      toast.error('Erro ao carregar usuários');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchUsers();
  }, [fetchUsers]);

  // Filter users based on tab and search
  const filteredUsers = users.filter((user) => {
    const matchesSearch =
      (user.full_name?.toLowerCase() || '').includes(search.toLowerCase()) ||
      user.email.toLowerCase().includes(search.toLowerCase());

    if (activeTab === 'admin') {
      return matchesSearch && user.roles.includes('super_admin');
    }

    return matchesSearch;
  });

  // Stats calculation
  const totalUsers = users.length;
  const superAdmins = users.filter(u => u.roles.includes('super_admin')).length;
  const admins = users.filter(u => u.roles.includes('admin')).length;
  const activeUsers = users.filter(u => !u.is_banned).length;

  // Handlers
  const handleViewProfile = (user: UserWithDetails) => {
    setSelectedUser(user);
    setFormDialogOpen(true);
  };

  const handleEditUser = (user: UserWithDetails) => {
    setSelectedUser(user);
    setFormDialogOpen(true);
  };

  const handleEditRole = (user: UserWithDetails) => {
    setSelectedUser(user);
    setRoleDialogOpen(true);
  };

  const handleEditModules = (user: UserWithDetails) => {
    setSelectedUser(user);
    setModulesDialogOpen(true);
  };

  const handleResetPassword = async (user: UserWithDetails) => {
    try {
      const response = await supabase.functions.invoke('admin-update-user', {
        body: {
          user_id: user.id,
          action: 'reset_password',
        },
      });

      if (response.error) throw new Error(response.error.message);
      if (response.data?.error) throw new Error(response.data.error);

      toast.success('E-mail de redefinição de senha enviado!');
    } catch (error: any) {
      console.error('Error resetting password:', error);
      toast.error(error.message || 'Erro ao resetar senha');
    }
  };

  const handleToggleBan = async (user: UserWithDetails) => {
    try {
      const action = user.is_banned ? 'unban' : 'ban';
      const response = await supabase.functions.invoke('admin-update-user', {
        body: {
          user_id: user.id,
          action,
        },
      });

      if (response.error) throw new Error(response.error.message);
      if (response.data?.error) throw new Error(response.data.error);

      toast.success(user.is_banned ? 'Usuário desbloqueado!' : 'Usuário bloqueado!');
      fetchUsers();
    } catch (error: any) {
      console.error('Error toggling ban:', error);
      toast.error(error.message || 'Erro ao alterar status');
    }
  };

  const handleCreateNew = () => {
    setSelectedUser(null);
    setFormDialogOpen(true);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">Usuários</h1>
          <p className="text-muted-foreground">Gerencie todos os usuários da plataforma</p>
        </div>
        <Button onClick={handleCreateNew}>
          <Plus className="h-4 w-4 mr-2" />
          Novo Usuário
        </Button>
      </div>

      {/* Stats */}
      <div className="grid gap-4 md:grid-cols-4">
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-2">
              <Users className="h-5 w-5 text-muted-foreground" />
              <div className="text-2xl font-bold">{totalUsers}</div>
            </div>
            <p className="text-sm text-muted-foreground">Total de Usuários</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-2">
              <div className="h-2 w-2 rounded-full bg-green-500" />
              <div className="text-2xl font-bold text-green-500">{activeUsers}</div>
            </div>
            <p className="text-sm text-muted-foreground">Ativos</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-2">
              <ShieldCheck className="h-5 w-5 text-primary" />
              <div className="text-2xl font-bold text-primary">{admins}</div>
            </div>
            <p className="text-sm text-muted-foreground">Admins</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-2">
              <ShieldCheck className="h-5 w-5 text-destructive" />
              <div className="text-2xl font-bold text-destructive">{superAdmins}</div>
            </div>
            <p className="text-sm text-muted-foreground">Super Admins</p>
          </CardContent>
        </Card>
      </div>

      {/* Tabs and Table */}
      <Card>
        <Tabs value={activeTab} onValueChange={setActiveTab}>
          <CardHeader>
            <div className="flex items-center justify-between gap-4 flex-wrap">
              <TabsList>
                <TabsTrigger value="geral" className="gap-2">
                  <Users className="h-4 w-4" />
                  Geral
                </TabsTrigger>
                <TabsTrigger value="admin" className="gap-2">
                  <ShieldCheck className="h-4 w-4" />
                  Admin
                </TabsTrigger>
              </TabsList>

              <div className="flex items-center gap-4">
                <div className="relative flex-1 min-w-[200px]">
                  <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <Input
                    placeholder="Buscar usuários..."
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    className="pl-10"
                  />
                </div>
                <Button variant="outline">
                  <Filter className="h-4 w-4 mr-2" />
                  Filtros
                </Button>
              </div>
            </div>
          </CardHeader>

          <CardContent>
            <TabsContent value="geral" className="mt-0">
              <UsersTable
                users={filteredUsers}
                loading={loading}
                onViewProfile={handleViewProfile}
                onEditUser={handleEditUser}
                onEditRole={handleEditRole}
                onEditModules={handleEditModules}
                onResetPassword={handleResetPassword}
                onToggleBan={handleToggleBan}
              />
            </TabsContent>

            <TabsContent value="admin" className="mt-0">
              <UsersTable
                users={filteredUsers}
                loading={loading}
                onViewProfile={handleViewProfile}
                onEditUser={handleEditUser}
                onEditRole={handleEditRole}
                onEditModules={handleEditModules}
                onResetPassword={handleResetPassword}
                onToggleBan={handleToggleBan}
              />
            </TabsContent>
          </CardContent>
        </Tabs>
      </Card>

      {/* Dialogs */}
      <UserFormDialog
        open={formDialogOpen}
        onOpenChange={setFormDialogOpen}
        user={selectedUser}
        onSuccess={fetchUsers}
      />

      <UserRoleDialog
        open={roleDialogOpen}
        onOpenChange={setRoleDialogOpen}
        user={selectedUser}
        onSuccess={fetchUsers}
      />

      <UserModulesDialog
        open={modulesDialogOpen}
        onOpenChange={setModulesDialogOpen}
        user={selectedUser}
        onSuccess={fetchUsers}
      />
    </div>
  );
}
