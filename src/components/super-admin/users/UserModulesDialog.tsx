import { useState, useEffect } from 'react';
import { Loader2, Package } from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Label } from '@/components/ui/label';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import type { UserWithDetails } from './UsersTable';

interface Module {
  id: string;
  name: string;
  description: string | null;
  icon: string | null;
}

interface UserModulesDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  user: UserWithDetails | null;
  onSuccess: () => void;
}

export function UserModulesDialog({ open, onOpenChange, user, onSuccess }: UserModulesDialogProps) {
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [modules, setModules] = useState<Module[]>([]);
  const [selectedModules, setSelectedModules] = useState<string[]>([]);

  useEffect(() => {
    if (open) {
      fetchModules();
      if (user?.modules) {
        setSelectedModules(user.modules.map(m => m.id));
      } else {
        setSelectedModules([]);
      }
    }
  }, [open, user]);

  const fetchModules = async () => {
    setLoading(true);
    try {
      const { data, error } = await supabase
        .from('modules')
        .select('id, name, description, icon')
        .eq('is_active', true)
        .order('name');

      if (error) throw error;
      setModules(data || []);
    } catch (error) {
      console.error('Error fetching modules:', error);
      toast.error('Erro ao carregar módulos');
    } finally {
      setLoading(false);
    }
  };

  const toggleModule = (moduleId: string) => {
    setSelectedModules(prev => 
      prev.includes(moduleId)
        ? prev.filter(id => id !== moduleId)
        : [...prev, moduleId]
    );
  };

  const handleSave = async () => {
    if (!user) return;
    
    setSaving(true);
    try {
      const response = await supabase.functions.invoke('admin-update-user', {
        body: {
          user_id: user.id,
          action: 'update_modules',
          module_ids: selectedModules,
        },
      });

      if (response.error) {
        throw new Error(response.error.message);
      }

      if (response.data?.error) {
        throw new Error(response.data.error);
      }

      toast.success('Módulos atualizados com sucesso!');
      onOpenChange(false);
      onSuccess();
    } catch (error: any) {
      console.error('Error updating modules:', error);
      toast.error(error.message || 'Erro ao atualizar módulos');
    } finally {
      setSaving(false);
    }
  };

  const selectAll = () => {
    setSelectedModules(modules.map(m => m.id));
  };

  const deselectAll = () => {
    setSelectedModules([]);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Configurar Módulos</DialogTitle>
          <DialogDescription>
            Selecione os módulos que {user?.full_name || user?.email} terá acesso
          </DialogDescription>
        </DialogHeader>

        {loading ? (
          <div className="flex items-center justify-center py-8">
            <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
          </div>
        ) : (
          <>
            <div className="flex justify-end gap-2 mb-2">
              <Button variant="ghost" size="sm" onClick={selectAll}>
                Selecionar Todos
              </Button>
              <Button variant="ghost" size="sm" onClick={deselectAll}>
                Limpar
              </Button>
            </div>

            <div className="space-y-3 max-h-[400px] overflow-y-auto">
              {modules.map((module) => (
                <div
                  key={module.id}
                  className="flex items-start space-x-3 rounded-lg border p-4 cursor-pointer hover:bg-muted/50 transition-colors"
                  onClick={() => toggleModule(module.id)}
                >
                  <Checkbox
                    id={module.id}
                    checked={selectedModules.includes(module.id)}
                    onCheckedChange={() => toggleModule(module.id)}
                  />
                  <Label htmlFor={module.id} className="flex-1 cursor-pointer">
                    <div className="flex items-center gap-2">
                      <Package className="h-4 w-4 text-primary" />
                      <span className="font-medium">{module.name}</span>
                    </div>
                    {module.description && (
                      <p className="text-sm text-muted-foreground mt-1">
                        {module.description}
                      </p>
                    )}
                  </Label>
                </div>
              ))}

              {modules.length === 0 && (
                <p className="text-center text-muted-foreground py-4">
                  Nenhum módulo disponível
                </p>
              )}
            </div>
          </>
        )}

        <div className="flex justify-between items-center pt-4">
          <p className="text-sm text-muted-foreground">
            {selectedModules.length} módulo(s) selecionado(s)
          </p>
          <div className="flex gap-2">
            <Button variant="outline" onClick={() => onOpenChange(false)}>
              Cancelar
            </Button>
            <Button onClick={handleSave} disabled={saving}>
              {saving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Salvar
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
