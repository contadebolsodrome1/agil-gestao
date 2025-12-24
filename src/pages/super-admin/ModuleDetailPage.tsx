import { useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';

import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import {
  ArrowLeft,
  Loader2,
  Database,
  Link2,
  Plus,
  Trash2,
  Info,
  Table,
  ArrowRight,
  Eye,
  Pencil,
  Users,
  Building2,
  CreditCard,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';
import { toast } from 'sonner';
import { TableSchemaDialog } from '@/components/modules/TableSchemaDialog';
import { InlineTableDataViewer } from '@/components/modules/InlineTableDataViewer';
import { ModuleExportButton } from '@/components/modules/ModuleExportButton';
import { ModuleFormDialog } from '@/components/financial/ModuleFormDialog';

interface ModuleTable {
  id: string;
  module_id: string;
  table_name: string;
  table_type: string;
  description: string | null;
}

interface ModuleConnection {
  id: string;
  source_module_id: string;
  target_module_id: string;
  connection_type: string;
  description: string | null;
  source_module?: { name: string; slug: string };
  target_module?: { name: string; slug: string };
}

interface Module {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  icon: string | null;
  price: number | null;
  is_active: boolean | null;
}

interface Plan {
  id: string;
  name: string;
  slug: string;
  price: number;
  is_active: boolean | null;
}

interface Tenant {
  id: string;
  name: string;
  slug: string;
  email: string;
  status: string | null;
  plan: string | null;
}

const TABLE_TYPES = [
  { value: 'main', label: 'Principal' },
  { value: 'auxiliary', label: 'Auxiliar' },
  { value: 'log', label: 'Log/Auditoria' },
];

const CONNECTION_TYPES = [
  { value: 'depends_on', label: 'Depende de' },
  { value: 'optional', label: 'Opcional' },
  { value: 'integrates_with', label: 'Integra com' },
];

// UUID validation regex
const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export default function ModuleDetailPage() {
  const { moduleId } = useParams<{ moduleId: string }>();
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  // Validate moduleId is a proper UUID (not literal :moduleId)
  const isValidModuleId = moduleId && !moduleId.includes(':') && UUID_REGEX.test(moduleId);

  const [tableDialogOpen, setTableDialogOpen] = useState(false);
  const [connectionDialogOpen, setConnectionDialogOpen] = useState(false);
  const [deleteTableDialog, setDeleteTableDialog] = useState<ModuleTable | null>(null);
  const [deleteConnectionDialog, setDeleteConnectionDialog] = useState<ModuleConnection | null>(null);
  const [editDialogOpen, setEditDialogOpen] = useState(false);

  const [newTable, setNewTable] = useState({ table_name: '', table_type: 'main', description: '' });
  const [newConnection, setNewConnection] = useState({ target_module_id: '', connection_type: 'depends_on', description: '' });
  const [schemaDialogTable, setSchemaDialogTable] = useState<string | null>(null);
  const [expandedTable, setExpandedTable] = useState<string | null>(null);

  // Fetch module details
  const { data: module, isLoading: moduleLoading } = useQuery({
    queryKey: ['module', moduleId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('modules')
        .select('*')
        .eq('id', moduleId!)
        .maybeSingle();

      if (error) throw error;
      return data as Module | null;
    },
    enabled: isValidModuleId
  });

  // Fetch module tables
  const { data: tables, isLoading: tablesLoading } = useQuery({
    queryKey: ['module-tables', moduleId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('module_tables')
        .select('*')
        .eq('module_id', moduleId!)
        .order('table_type', { ascending: true });

      if (error) throw error;
      return data as ModuleTable[];
    },
    enabled: isValidModuleId
  });

  // Fetch module connections with related module names
  const { data: connections, isLoading: connectionsLoading } = useQuery({
    queryKey: ['module-connections', moduleId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('module_connections')
        .select('*')
        .or(`source_module_id.eq.${moduleId},target_module_id.eq.${moduleId}`);

      if (error) throw error;

      // Fetch related module names
      const moduleIds = new Set<string>();
      data.forEach(conn => {
        moduleIds.add(conn.source_module_id);
        moduleIds.add(conn.target_module_id);
      });

      const { data: modulesData } = await supabase
        .from('modules')
        .select('id, name, slug')
        .in('id', Array.from(moduleIds));

      const modulesMap = new Map(modulesData?.map(m => [m.id, m]) || []);

      return data.map(conn => ({
        ...conn,
        source_module: modulesMap.get(conn.source_module_id),
        target_module: modulesMap.get(conn.target_module_id)
      })) as ModuleConnection[];
    },
    enabled: isValidModuleId
  });

  // Fetch all modules for connection dropdown
  const { data: allModules } = useQuery({
    queryKey: ['all-modules', moduleId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('modules')
        .select('id, name, slug')
        .neq('id', moduleId!)
        .order('name');

      if (error) throw error;
      return data;
    },
    enabled: isValidModuleId
  });

  // Fetch available database tables for the dropdown
  interface AvailableTable {
    table_name: string;
    row_count: number;
    is_already_linked: boolean;
    linked_module_name: string | null;
  }

  const { data: availableTables, isLoading: availableTablesLoading } = useQuery({
    queryKey: ['available-database-tables'],
    queryFn: async () => {
      const { data, error } = await supabase.functions.invoke('list-database-tables');
      if (error) throw error;
      return data.tables as AvailableTable[];
    },
    enabled: tableDialogOpen
  });

  // Fetch plans that include this module
  const { data: connectedPlans, isLoading: plansLoading } = useQuery({
    queryKey: ['module-connected-plans', moduleId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('plan_modules')
        .select('plan_id, plans!inner(id, name, slug, price, is_active)')
        .eq('module_id', moduleId!);

      if (error) throw error;
      return data.map(pm => pm.plans) as Plan[];
    },
    enabled: isValidModuleId
  });

  // Fetch tenants using this module
  const { data: connectedTenants, isLoading: tenantsLoading } = useQuery({
    queryKey: ['module-connected-tenants', moduleId, module?.slug],
    queryFn: async () => {
      if (!module?.slug) return [];
      
      const { data, error } = await supabase
        .from('tenants')
        .select('id, name, slug, email, status, plan')
        .contains('modules', [module.slug]);

      if (error) throw error;
      return data as Tenant[];
    },
    enabled: isValidModuleId && !!module?.slug
  });

  // Add table mutation
  const addTableMutation = useMutation({
    mutationFn: async (tableData: typeof newTable) => {
      const { error } = await supabase.from('module_tables').insert({
        module_id: moduleId,
        ...tableData
      });
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['module-tables', moduleId] });
      queryClient.invalidateQueries({ queryKey: ['available-database-tables'] });
      toast.success('Tabela adicionada com sucesso');
      setTableDialogOpen(false);
      setNewTable({ table_name: '', table_type: 'main', description: '' });
    },
    onError: (error) => {
      toast.error('Erro ao adicionar tabela: ' + error.message);
    }
  });

  // Delete table mutation
  const deleteTableMutation = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from('module_tables').delete().eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['module-tables', moduleId] });
      queryClient.invalidateQueries({ queryKey: ['available-database-tables'] });
      toast.success('Tabela removida');
      setDeleteTableDialog(null);
    },
    onError: (error) => {
      toast.error('Erro ao remover tabela: ' + error.message);
    }
  });

  // Add connection mutation
  const addConnectionMutation = useMutation({
    mutationFn: async (connData: typeof newConnection) => {
      const { error } = await supabase.from('module_connections').insert({
        source_module_id: moduleId,
        ...connData
      });
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['module-connections', moduleId] });
      toast.success('Conexão adicionada com sucesso');
      setConnectionDialogOpen(false);
      setNewConnection({ target_module_id: '', connection_type: 'depends_on', description: '' });
    },
    onError: (error) => {
      toast.error('Erro ao adicionar conexão: ' + error.message);
    }
  });

  // Delete connection mutation
  const deleteConnectionMutation = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from('module_connections').delete().eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['module-connections', moduleId] });
      toast.success('Conexão removida');
      setDeleteConnectionDialog(null);
    },
    onError: (error) => {
      toast.error('Erro ao remover conexão: ' + error.message);
    }
  });

  const handleEditSuccess = () => {
    queryClient.invalidateQueries({ queryKey: ['module', moduleId] });
  };

  const getTableTypeBadge = (type: string) => {
    const variants: Record<string, 'default' | 'secondary' | 'outline'> = {
      main: 'default',
      auxiliary: 'secondary',
      log: 'outline'
    };
    const labels: Record<string, string> = {
      main: 'Principal',
      auxiliary: 'Auxiliar',
      log: 'Log'
    };
    return <Badge variant={variants[type] || 'outline'}>{labels[type] || type}</Badge>;
  };

  const getConnectionTypeBadge = (type: string) => {
    const colors: Record<string, string> = {
      depends_on: 'bg-destructive/10 text-destructive',
      optional: 'bg-muted text-muted-foreground',
      integrates_with: 'bg-primary/10 text-primary'
    };
    const labels: Record<string, string> = {
      depends_on: 'Depende de',
      optional: 'Opcional',
      integrates_with: 'Integra com'
    };
    return (
      <span className={`px-2 py-1 rounded text-xs font-medium ${colors[type] || ''}`}>
        {labels[type] || type}
      </span>
    );
  };

  const getStatusBadge = (status: string | null) => {
    switch (status) {
      case 'active':
        return <Badge variant="default">Ativo</Badge>;
      case 'trial':
        return <Badge variant="secondary">Trial</Badge>;
      case 'suspended':
        return <Badge variant="destructive">Suspenso</Badge>;
      default:
        return <Badge variant="outline">{status || 'N/A'}</Badge>;
    }
  };

  const toggleTableExpand = (tableName: string) => {
    setExpandedTable(prev => prev === tableName ? null : tableName);
  };

  if (moduleLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
      </div>
    );
  }

  if (!module) {
    return (
      <div className="flex flex-col items-center justify-center h-64 gap-4">
        <p className="text-muted-foreground">Módulo não encontrado</p>
        <Button variant="outline" onClick={() => navigate('/super-admin/modules')}>
          <ArrowLeft className="h-4 w-4 mr-2" />
          Voltar
        </Button>
      </div>
    );
  }

  const totalConnectedAccounts = (connectedPlans?.length || 0) + (connectedTenants?.length || 0);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center gap-4">
        <Button variant="ghost" size="icon" onClick={() => navigate('/super-admin/modules')}>
          <ArrowLeft className="h-5 w-5" />
        </Button>
        <div className="flex-1">
          <div className="flex items-center gap-3">
            <h1 className="text-3xl font-bold">{module.name}</h1>
            <Badge variant={module.is_active ? 'default' : 'secondary'}>
              {module.is_active ? 'Ativo' : 'Inativo'}
            </Badge>
          </div>
          <p className="text-muted-foreground">{module.slug}</p>
        </div>
        <Button variant="outline" onClick={() => setEditDialogOpen(true)}>
          <Pencil className="h-4 w-4 mr-2" />
          Editar
        </Button>
        <ModuleExportButton module={module} />
      </div>

      {/* Tabs */}
      <Tabs defaultValue="info" className="space-y-4">
        <TabsList>
          <TabsTrigger value="info" className="gap-2">
            <Info className="h-4 w-4" />
            Informações
          </TabsTrigger>
          <TabsTrigger value="tables" className="gap-2">
            <Database className="h-4 w-4" />
            Banco de Dados
            {tables && tables.length > 0 && (
              <Badge variant="secondary" className="ml-1">{tables.length}</Badge>
            )}
          </TabsTrigger>
          <TabsTrigger value="connections" className="gap-2">
            <Link2 className="h-4 w-4" />
            Conexões
            {connections && connections.length > 0 && (
              <Badge variant="secondary" className="ml-1">{connections.length}</Badge>
            )}
          </TabsTrigger>
          <TabsTrigger value="accounts" className="gap-2">
            <Users className="h-4 w-4" />
            Contas Conectadas
            {totalConnectedAccounts > 0 && (
              <Badge variant="secondary" className="ml-1">{totalConnectedAccounts}</Badge>
            )}
          </TabsTrigger>
        </TabsList>

        {/* Info Tab */}
        <TabsContent value="info">
          <Card>
            <CardHeader>
              <CardTitle>Informações Gerais</CardTitle>
              <CardDescription>Dados básicos do módulo</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label className="text-muted-foreground">Nome</Label>
                  <p className="font-medium">{module.name}</p>
                </div>
                <div>
                  <Label className="text-muted-foreground">Slug</Label>
                  <p className="font-medium">{module.slug}</p>
                </div>
                <div>
                  <Label className="text-muted-foreground">Preço</Label>
                  <p className="font-medium">
                    {module.price ? `R$ ${module.price.toFixed(2)}` : 'Gratuito'}
                  </p>
                </div>
                <div>
                  <Label className="text-muted-foreground">Ícone</Label>
                  <p className="font-medium">{module.icon || 'Nenhum'}</p>
                </div>
              </div>
              {module.description && (
                <div>
                  <Label className="text-muted-foreground">Descrição</Label>
                  <p className="font-medium">{module.description}</p>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* Tables Tab */}
        <TabsContent value="tables">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <div>
                <CardTitle>Tabelas do Banco de Dados</CardTitle>
                <CardDescription>
                  Tabelas gerenciadas por este módulo
                </CardDescription>
              </div>
              <Button onClick={() => setTableDialogOpen(true)}>
                <Plus className="h-4 w-4 mr-2" />
                Adicionar Tabela
              </Button>
            </CardHeader>
            <CardContent>
              {tablesLoading ? (
                <div className="flex justify-center py-8">
                  <Loader2 className="h-6 w-6 animate-spin" />
                </div>
              ) : tables && tables.length > 0 ? (
                <div className="space-y-3">
                  {tables.map((table) => (
                    <div key={table.id}>
                      <div
                        className="flex items-center justify-between p-4 rounded-lg border bg-card"
                      >
                        <div className="flex items-center gap-3">
                          <Table className="h-5 w-5 text-muted-foreground" />
                          <div>
                            <p className="font-medium font-mono">{table.table_name}</p>
                            {table.description && (
                              <p className="text-sm text-muted-foreground">{table.description}</p>
                            )}
                          </div>
                        </div>
                        <div className="flex items-center gap-3">
                          {getTableTypeBadge(table.table_type)}
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => toggleTableExpand(table.table_name)}
                          >
                            {expandedTable === table.table_name ? (
                              <>
                                <ChevronUp className="h-4 w-4 mr-2" />
                                Fechar Dados
                              </>
                            ) : (
                              <>
                                <ChevronDown className="h-4 w-4 mr-2" />
                                Ver Dados
                              </>
                            )}
                          </Button>
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => setSchemaDialogTable(table.table_name)}
                          >
                            <Eye className="h-4 w-4 mr-2" />
                            Ver Schema
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="text-destructive hover:text-destructive"
                            onClick={() => setDeleteTableDialog(table)}
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      </div>
                      {expandedTable === table.table_name && (
                        <InlineTableDataViewer
                          tableName={table.table_name}
                          onClose={() => setExpandedTable(null)}
                        />
                      )}
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-12">
                  <Database className="h-16 w-16 mx-auto mb-4 text-muted-foreground/50" />
                  <h3 className="text-lg font-medium mb-2">Nenhuma tabela vinculada</h3>
                  <p className="text-muted-foreground mb-6 max-w-md mx-auto">
                    Vincule as tabelas do banco de dados que pertencem a este módulo para gerenciar seus dados e visualizar schemas.
                  </p>
                  <Button onClick={() => setTableDialogOpen(true)}>
                    <Plus className="h-4 w-4 mr-2" />
                    Adicionar Primeira Tabela
                  </Button>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* Connections Tab */}
        <TabsContent value="connections">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <div>
                <CardTitle>Conexões com Outros Módulos</CardTitle>
                <CardDescription>
                  Dependências e integrações entre módulos
                </CardDescription>
              </div>
              <Button onClick={() => setConnectionDialogOpen(true)}>
                <Plus className="h-4 w-4 mr-2" />
                Adicionar Conexão
              </Button>
            </CardHeader>
            <CardContent>
              {connectionsLoading ? (
                <div className="flex justify-center py-8">
                  <Loader2 className="h-6 w-6 animate-spin" />
                </div>
              ) : connections && connections.length > 0 ? (
                <div className="space-y-3">
                  {connections.map((conn) => {
                    const isSource = conn.source_module_id === moduleId;
                    const otherModule = isSource ? conn.target_module : conn.source_module;

                    return (
                      <div
                        key={conn.id}
                        className="flex items-center justify-between p-4 rounded-lg border bg-card"
                      >
                        <div className="flex items-center gap-3">
                          <div className="flex items-center gap-2">
                            <span className="font-medium">{module.name}</span>
                            <ArrowRight className="h-4 w-4 text-muted-foreground" />
                            <span className="font-medium text-primary">
                              {otherModule?.name || 'Módulo desconhecido'}
                            </span>
                          </div>
                        </div>
                        <div className="flex items-center gap-3">
                          {getConnectionTypeBadge(conn.connection_type)}
                          <Button
                            variant="ghost"
                            size="icon"
                            className="text-destructive hover:text-destructive"
                            onClick={() => setDeleteConnectionDialog(conn)}
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div className="text-center py-8 text-muted-foreground">
                  <Link2 className="h-12 w-12 mx-auto mb-4 opacity-50" />
                  <p>Nenhuma conexão com outros módulos</p>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* Connected Accounts Tab */}
        <TabsContent value="accounts">
          <div className="grid gap-6 md:grid-cols-2">
            {/* Plans with this Module */}
            <Card>
              <CardHeader>
                <div className="flex items-center gap-2">
                  <CreditCard className="h-5 w-5 text-primary" />
                  <CardTitle className="text-lg">Planos com este Módulo</CardTitle>
                </div>
                <CardDescription>
                  Planos que incluem o módulo {module.name}
                </CardDescription>
              </CardHeader>
              <CardContent>
                {plansLoading ? (
                  <div className="flex justify-center py-8">
                    <Loader2 className="h-6 w-6 animate-spin" />
                  </div>
                ) : connectedPlans && connectedPlans.length > 0 ? (
                  <div className="space-y-3">
                    {connectedPlans.map((plan) => (
                      <div
                        key={plan.id}
                        className="flex items-center justify-between p-3 rounded-lg border bg-card"
                      >
                        <div>
                          <p className="font-medium">{plan.name}</p>
                          <p className="text-sm text-muted-foreground">{plan.slug}</p>
                        </div>
                        <div className="flex items-center gap-2">
                          <Badge variant="outline">
                            R$ {plan.price?.toFixed(2) || '0.00'}
                          </Badge>
                          <Badge variant={plan.is_active ? 'default' : 'secondary'}>
                            {plan.is_active ? 'Ativo' : 'Inativo'}
                          </Badge>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-8 text-muted-foreground">
                    <CreditCard className="h-12 w-12 mx-auto mb-4 opacity-50" />
                    <p>Nenhum plano inclui este módulo</p>
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Tenants using this Module */}
            <Card>
              <CardHeader>
                <div className="flex items-center gap-2">
                  <Building2 className="h-5 w-5 text-primary" />
                  <CardTitle className="text-lg">Tenants Usando</CardTitle>
                </div>
                <CardDescription>
                  Empresas com o módulo {module.name} ativo
                </CardDescription>
              </CardHeader>
              <CardContent>
                {tenantsLoading ? (
                  <div className="flex justify-center py-8">
                    <Loader2 className="h-6 w-6 animate-spin" />
                  </div>
                ) : connectedTenants && connectedTenants.length > 0 ? (
                  <div className="space-y-3">
                    {connectedTenants.map((tenant) => (
                      <div
                        key={tenant.id}
                        className="flex items-center justify-between p-3 rounded-lg border bg-card"
                      >
                        <div>
                          <p className="font-medium">{tenant.name}</p>
                          <p className="text-sm text-muted-foreground">{tenant.email}</p>
                        </div>
                        <div className="flex items-center gap-2">
                          {tenant.plan && (
                            <Badge variant="outline">{tenant.plan}</Badge>
                          )}
                          {getStatusBadge(tenant.status)}
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-8 text-muted-foreground">
                    <Building2 className="h-12 w-12 mx-auto mb-4 opacity-50" />
                    <p>Nenhum tenant está usando este módulo</p>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        </TabsContent>
      </Tabs>

      {/* Edit Module Dialog */}
      <ModuleFormDialog
        open={editDialogOpen}
        onOpenChange={setEditDialogOpen}
        module={module}
        onSuccess={handleEditSuccess}
      />

      {/* Add Table Dialog */}
      <Dialog open={tableDialogOpen} onOpenChange={setTableDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Adicionar Tabela</DialogTitle>
            <DialogDescription>
              Vincule uma tabela do banco de dados a este módulo
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="table_name">Nome da Tabela</Label>
              <Select
                value={newTable.table_name}
                onValueChange={(value) => setNewTable({ ...newTable, table_name: value })}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Selecione uma tabela" />
                </SelectTrigger>
                <SelectContent>
                  {availableTablesLoading ? (
                    <div className="flex items-center justify-center p-4">
                      <Loader2 className="h-4 w-4 animate-spin mr-2" />
                      <span className="text-sm text-muted-foreground">Carregando tabelas...</span>
                    </div>
                  ) : availableTables && availableTables.length > 0 ? (
                    availableTables.map((table) => (
                      <SelectItem 
                        key={table.table_name} 
                        value={table.table_name}
                        disabled={table.is_already_linked}
                      >
                        <div className="flex items-center gap-2">
                          <span className="font-mono">{table.table_name}</span>
                          {table.is_already_linked && (
                            <Badge variant="outline" className="text-xs">
                              {table.linked_module_name}
                            </Badge>
                          )}
                        </div>
                      </SelectItem>
                    ))
                  ) : (
                    <div className="p-4 text-center text-sm text-muted-foreground">
                      Nenhuma tabela disponível
                    </div>
                  )}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="table_type">Tipo</Label>
              <Select
                value={newTable.table_type}
                onValueChange={(value) => setNewTable({ ...newTable, table_type: value })}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {TABLE_TYPES.map((type) => (
                    <SelectItem key={type.value} value={type.value}>
                      {type.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="table_description">Descrição (opcional)</Label>
              <Textarea
                id="table_description"
                placeholder="Descreva o propósito desta tabela"
                value={newTable.description}
                onChange={(e) => setNewTable({ ...newTable, description: e.target.value })}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setTableDialogOpen(false)}>
              Cancelar
            </Button>
            <Button
              onClick={() => addTableMutation.mutate(newTable)}
              disabled={!newTable.table_name || addTableMutation.isPending}
            >
              {addTableMutation.isPending ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                'Adicionar'
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Add Connection Dialog */}
      <Dialog open={connectionDialogOpen} onOpenChange={setConnectionDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Adicionar Conexão</DialogTitle>
            <DialogDescription>
              Defina uma conexão ou dependência com outro módulo
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="target_module">Módulo de Destino</Label>
              <Select
                value={newConnection.target_module_id}
                onValueChange={(value) => setNewConnection({ ...newConnection, target_module_id: value })}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Selecione um módulo" />
                </SelectTrigger>
                <SelectContent>
                  {allModules?.map((m) => (
                    <SelectItem key={m.id} value={m.id}>
                      {m.name} ({m.slug})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="connection_type">Tipo de Conexão</Label>
              <Select
                value={newConnection.connection_type}
                onValueChange={(value) => setNewConnection({ ...newConnection, connection_type: value })}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {CONNECTION_TYPES.map((type) => (
                    <SelectItem key={type.value} value={type.value}>
                      {type.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="connection_description">Descrição (opcional)</Label>
              <Textarea
                id="connection_description"
                placeholder="Descreva esta conexão"
                value={newConnection.description}
                onChange={(e) => setNewConnection({ ...newConnection, description: e.target.value })}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setConnectionDialogOpen(false)}>
              Cancelar
            </Button>
            <Button
              onClick={() => addConnectionMutation.mutate(newConnection)}
              disabled={!newConnection.target_module_id || addConnectionMutation.isPending}
            >
              {addConnectionMutation.isPending ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                'Adicionar'
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete Table Confirmation */}
      <AlertDialog open={!!deleteTableDialog} onOpenChange={() => setDeleteTableDialog(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Remover Tabela</AlertDialogTitle>
            <AlertDialogDescription>
              Remover a tabela "{deleteTableDialog?.table_name}" deste módulo?
              Isso não afeta a tabela no banco de dados.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              onClick={() => deleteTableDialog && deleteTableMutation.mutate(deleteTableDialog.id)}
            >
              Remover
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Delete Connection Confirmation */}
      <AlertDialog open={!!deleteConnectionDialog} onOpenChange={() => setDeleteConnectionDialog(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Remover Conexão</AlertDialogTitle>
            <AlertDialogDescription>
              Remover esta conexão entre módulos?
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              onClick={() => deleteConnectionDialog && deleteConnectionMutation.mutate(deleteConnectionDialog.id)}
            >
              Remover
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Table Schema Dialog */}
      <TableSchemaDialog
        tableName={schemaDialogTable}
        open={!!schemaDialogTable}
        onClose={() => setSchemaDialogTable(null)}
      />
    </div>
  );
}
