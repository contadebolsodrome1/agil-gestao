import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Loader2, Plus, Layers, Database, Link2, Edit, Trash2, Upload } from 'lucide-react';
import { toast } from 'sonner';
import { ModuleFormDialog } from '@/components/financial/ModuleFormDialog';
import { ModuleImportDialog } from '@/components/modules/ModuleImportDialog';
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

interface Module {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  icon: string | null;
  price: number | null;
  is_active: boolean | null;
  created_at: string | null;
  tables_count?: number;
  connections_count?: number;
}

export default function ModulesPage() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [formDialogOpen, setFormDialogOpen] = useState(false);
  const [editingModule, setEditingModule] = useState<Module | null>(null);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [moduleToDelete, setModuleToDelete] = useState<Module | null>(null);
  const [importDialogOpen, setImportDialogOpen] = useState(false);

  const { data: modules, isLoading } = useQuery({
    queryKey: ['modules-with-counts'],
    queryFn: async () => {
      const { data: modulesData, error: modulesError } = await supabase
        .from('modules')
        .select('*')
        .order('name');

      if (modulesError) throw modulesError;

      // Get counts for each module
      const modulesWithCounts = await Promise.all(
        modulesData.map(async (module) => {
          const [tablesResult, connectionsResult] = await Promise.all([
            supabase.from('module_tables').select('id', { count: 'exact', head: true }).eq('module_id', module.id),
            supabase.from('module_connections').select('id', { count: 'exact', head: true }).or(`source_module_id.eq.${module.id},target_module_id.eq.${module.id}`)
          ]);

          return {
            ...module,
            tables_count: tablesResult.count || 0,
            connections_count: connectionsResult.count || 0
          };
        })
      );

      return modulesWithCounts as Module[];
    }
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from('modules').delete().eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['modules-with-counts'] });
      toast.success('Módulo excluído com sucesso');
      setDeleteDialogOpen(false);
      setModuleToDelete(null);
    },
    onError: (error) => {
      toast.error('Erro ao excluir módulo: ' + error.message);
    }
  });

  const handleEdit = (module: Module, e: React.MouseEvent) => {
    e.stopPropagation();
    setEditingModule(module);
    setFormDialogOpen(true);
  };

  const handleDelete = (module: Module, e: React.MouseEvent) => {
    e.stopPropagation();
    setModuleToDelete(module);
    setDeleteDialogOpen(true);
  };

  const handleFormSuccess = () => {
    setFormDialogOpen(false);
    setEditingModule(null);
    queryClient.invalidateQueries({ queryKey: ['modules-with-counts'] });
  };

  const getIconEmoji = (icon: string | null) => {
    const iconMap: Record<string, string> = {
      'shopping-cart': '🛒',
      'package': '📦',
      'wallet': '💰',
      'users': '👥',
      'chart': '📊',
      'calendar': '📅',
      'file': '📄',
      'settings': '⚙️',
    };
    return iconMap[icon || ''] || '📦';
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">Módulos</h1>
          <p className="text-muted-foreground">
            Gerencie os módulos do sistema, suas tabelas e conexões
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" onClick={() => setImportDialogOpen(true)}>
            <Upload className="h-4 w-4 mr-2" />
            Importar
          </Button>
          <Button onClick={() => setFormDialogOpen(true)}>
            <Plus className="h-4 w-4 mr-2" />
            Novo Módulo
          </Button>
        </div>
      </div>

      {/* Modules Grid */}
      {modules && modules.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {modules.map((module) => (
            <Card
              key={module.id}
              className="cursor-pointer hover:shadow-lg transition-shadow"
              onClick={() => navigate(`/super-admin/modules/${module.id}`)}
            >
              <CardHeader className="pb-3">
                <div className="flex items-start justify-between">
                  <div className="flex items-center gap-3">
                    <span className="text-3xl">{getIconEmoji(module.icon)}</span>
                    <div>
                      <CardTitle className="text-lg">{module.name}</CardTitle>
                      <CardDescription className="text-xs">{module.slug}</CardDescription>
                    </div>
                  </div>
                  <Badge variant={module.is_active ? 'default' : 'secondary'}>
                    {module.is_active ? 'Ativo' : 'Inativo'}
                  </Badge>
                </div>
              </CardHeader>
              <CardContent className="space-y-4">
                {module.description && (
                  <p className="text-sm text-muted-foreground line-clamp-2">
                    {module.description}
                  </p>
                )}

                <div className="flex items-center justify-between text-sm">
                  <span className="font-semibold text-primary">
                    {module.price ? `R$ ${module.price.toFixed(2)}` : 'Gratuito'}
                  </span>
                </div>

                <div className="flex items-center gap-4 text-xs text-muted-foreground">
                  <div className="flex items-center gap-1">
                    <Database className="h-3.5 w-3.5" />
                    <span>{module.tables_count} tabelas</span>
                  </div>
                  <div className="flex items-center gap-1">
                    <Link2 className="h-3.5 w-3.5" />
                    <span>{module.connections_count} conexões</span>
                  </div>
                </div>

                <div className="flex items-center gap-2 pt-2 border-t">
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={(e) => handleEdit(module, e)}
                  >
                    <Edit className="h-4 w-4 mr-1" />
                    Editar
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    className="text-destructive hover:text-destructive"
                    onClick={(e) => handleDelete(module, e)}
                  >
                    <Trash2 className="h-4 w-4 mr-1" />
                    Excluir
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      ) : (
        <Card className="py-12">
          <CardContent className="flex flex-col items-center justify-center text-center">
            <Layers className="h-12 w-12 text-muted-foreground mb-4" />
            <h3 className="text-lg font-semibold mb-2">Nenhum módulo cadastrado</h3>
            <p className="text-muted-foreground mb-4">
              Comece criando seu primeiro módulo
            </p>
            <Button onClick={() => setFormDialogOpen(true)}>
              <Plus className="h-4 w-4 mr-2" />
              Criar Módulo
            </Button>
          </CardContent>
        </Card>
      )}

      {/* Form Dialog */}
      <ModuleFormDialog
        open={formDialogOpen}
        onOpenChange={setFormDialogOpen}
        module={editingModule}
        onSuccess={handleFormSuccess}
      />

      {/* Delete Confirmation Dialog */}
      <AlertDialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Excluir Módulo</AlertDialogTitle>
            <AlertDialogDescription>
              Tem certeza que deseja excluir o módulo "{moduleToDelete?.name}"?
              Esta ação não pode ser desfeita e removerá todas as tabelas e conexões associadas.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              onClick={() => moduleToDelete && deleteMutation.mutate(moduleToDelete.id)}
            >
              {deleteMutation.isPending ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                'Excluir'
              )}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Import Dialog */}
      <ModuleImportDialog
        open={importDialogOpen}
        onOpenChange={setImportDialogOpen}
      />
    </div>
  );
}
