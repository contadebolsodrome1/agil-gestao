import { useState, useCallback } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { 
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { 
  Alert,
  AlertDescription,
  AlertTitle,
} from '@/components/ui/alert';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Dropzone } from '@/components/ui/dropzone';
import { 
  Upload, 
  Loader2, 
  CheckCircle, 
  AlertCircle,
  FileJson,
  Table,
  Link2
} from 'lucide-react';
import { toast } from 'sonner';

interface ModuleImportData {
  version: string;
  exported_at: string;
  module: {
    name: string;
    slug: string;
    description: string | null;
    icon: string | null;
    price: number | null;
    is_active: boolean | null;
  };
  tables: Array<{
    table_name: string;
    table_type: string;
    description: string | null;
  }>;
  connections: Array<{
    target_module_slug: string;
    connection_type: string;
    description: string | null;
  }>;
}

interface ModuleImportDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

type ImportMode = 'create_new' | 'update_existing' | 'tables_only';

export function ModuleImportDialog({ open, onOpenChange }: ModuleImportDialogProps) {
  const queryClient = useQueryClient();
  const [importing, setImporting] = useState(false);
  const [importData, setImportData] = useState<ModuleImportData | null>(null);
  const [parseError, setParseError] = useState<string | null>(null);
  const [existingModuleId, setExistingModuleId] = useState<string | null>(null);
  const [importMode, setImportMode] = useState<ImportMode>('create_new');

  const resetState = () => {
    setImportData(null);
    setParseError(null);
    setExistingModuleId(null);
    setImportMode('create_new');
  };

  const handleFileChange = useCallback(async (files: File[]) => {
    resetState();
    
    const file = files[0];
    if (!file) return;

    try {
      const text = await file.text();
      const data = JSON.parse(text) as ModuleImportData;

      // Validate structure
      if (!data.module || !data.module.name || !data.module.slug) {
        throw new Error('Arquivo inválido: faltam dados do módulo');
      }

      if (!Array.isArray(data.tables)) {
        throw new Error('Arquivo inválido: formato de tabelas incorreto');
      }

      if (!Array.isArray(data.connections)) {
        throw new Error('Arquivo inválido: formato de conexões incorreto');
      }

      // Check if module exists
      const { data: existing } = await supabase
        .from('modules')
        .select('id')
        .eq('slug', data.module.slug)
        .maybeSingle();

      if (existing) {
        setExistingModuleId(existing.id);
        setImportMode('update_existing');
      }

      setImportData(data);
    } catch (err) {
      console.error('Error parsing file:', err);
      setParseError(err instanceof Error ? err.message : 'Erro ao processar arquivo');
    }
  }, []);

  const handleImport = async () => {
    if (!importData) return;

    setImporting(true);
    try {
      let moduleId: string;

      if (importMode === 'create_new' || (importMode === 'update_existing' && !existingModuleId)) {
        // Create new module
        const slug = importMode === 'create_new' && existingModuleId 
          ? `${importData.module.slug}-${Date.now()}`
          : importData.module.slug;

        const { data: newModule, error: moduleError } = await supabase
          .from('modules')
          .insert({
            name: importMode === 'create_new' && existingModuleId 
              ? `${importData.module.name} (importado)`
              : importData.module.name,
            slug,
            description: importData.module.description,
            icon: importData.module.icon,
            price: importData.module.price,
            is_active: importData.module.is_active ?? true
          })
          .select('id')
          .single();

        if (moduleError) throw moduleError;
        moduleId = newModule.id;
      } else if (importMode === 'update_existing' && existingModuleId) {
        // Update existing module
        const { error: updateError } = await supabase
          .from('modules')
          .update({
            name: importData.module.name,
            description: importData.module.description,
            icon: importData.module.icon,
            price: importData.module.price,
            is_active: importData.module.is_active ?? true
          })
          .eq('id', existingModuleId);

        if (updateError) throw updateError;
        moduleId = existingModuleId;

        // Delete existing tables and connections
        await supabase.from('module_tables').delete().eq('module_id', existingModuleId);
        await supabase.from('module_connections').delete().eq('source_module_id', existingModuleId);
      } else {
        // tables_only mode - need to select a module
        if (!existingModuleId) {
          throw new Error('Nenhum módulo existente para importar tabelas');
        }
        moduleId = existingModuleId;
      }

      // Import tables
      if (importData.tables.length > 0) {
        const tablesToInsert = importData.tables.map(t => ({
          module_id: moduleId,
          table_name: t.table_name,
          table_type: t.table_type || 'main',
          description: t.description
        }));

        const { error: tablesError } = await supabase
          .from('module_tables')
          .insert(tablesToInsert);

        if (tablesError) throw tablesError;
      }

      // Import connections
      if (importData.connections.length > 0) {
        // Get target module IDs by slug
        const targetSlugs = importData.connections.map(c => c.target_module_slug);
        const { data: targetModules } = await supabase
          .from('modules')
          .select('id, slug')
          .in('slug', targetSlugs);

        const slugToId = new Map(targetModules?.map(m => [m.slug, m.id]) || []);

        const connectionsToInsert = importData.connections
          .filter(c => slugToId.has(c.target_module_slug))
          .map(c => ({
            source_module_id: moduleId,
            target_module_id: slugToId.get(c.target_module_slug)!,
            connection_type: c.connection_type || 'depends_on',
            description: c.description
          }));

        if (connectionsToInsert.length > 0) {
          const { error: connectionsError } = await supabase
            .from('module_connections')
            .insert(connectionsToInsert);

          if (connectionsError) throw connectionsError;
        }

        // Warn about missing target modules
        const missingModules = importData.connections.filter(c => !slugToId.has(c.target_module_slug));
        if (missingModules.length > 0) {
          toast.warning(`${missingModules.length} conexões não foram importadas: módulos não encontrados`);
        }
      }

      toast.success('Módulo importado com sucesso');
      queryClient.invalidateQueries({ queryKey: ['modules-with-counts'] });
      onOpenChange(false);
      resetState();
    } catch (err) {
      console.error('Error importing module:', err);
      toast.error('Erro ao importar módulo: ' + (err instanceof Error ? err.message : 'Erro desconhecido'));
    } finally {
      setImporting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={(isOpen) => { onOpenChange(isOpen); if (!isOpen) resetState(); }}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Upload className="h-5 w-5" />
            Importar Módulo
          </DialogTitle>
          <DialogDescription>
            Faça upload de um arquivo JSON exportado anteriormente
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          {!importData && !parseError && (
            <Dropzone
              accept=".json"
              maxFiles={1}
              onFilesSelected={handleFileChange}
            />
          )}

          {parseError && (
            <Alert variant="destructive">
              <AlertCircle className="h-4 w-4" />
              <AlertTitle>Erro ao processar arquivo</AlertTitle>
              <AlertDescription>{parseError}</AlertDescription>
            </Alert>
          )}

          {importData && (
            <div className="space-y-4">
              <Alert>
                <CheckCircle className="h-4 w-4" />
                <AlertTitle>Arquivo válido</AlertTitle>
                <AlertDescription>
                  Versão {importData.version} - Exportado em {new Date(importData.exported_at).toLocaleDateString()}
                </AlertDescription>
              </Alert>

              <div className="border rounded-lg p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <h4 className="font-semibold">{importData.module.name}</h4>
                  <Badge variant={importData.module.is_active ? 'default' : 'secondary'}>
                    {importData.module.is_active ? 'Ativo' : 'Inativo'}
                  </Badge>
                </div>
                <p className="text-sm text-muted-foreground">{importData.module.description || 'Sem descrição'}</p>
                
                <div className="flex items-center gap-4 text-sm">
                  <div className="flex items-center gap-1">
                    <Table className="h-4 w-4" />
                    <span>{importData.tables.length} tabelas</span>
                  </div>
                  <div className="flex items-center gap-1">
                    <Link2 className="h-4 w-4" />
                    <span>{importData.connections.length} conexões</span>
                  </div>
                </div>

                {importData.tables.length > 0 && (
                  <div className="pt-2 border-t">
                    <p className="text-xs font-medium text-muted-foreground mb-2">Tabelas:</p>
                    <ScrollArea className="max-h-24">
                      <div className="flex flex-wrap gap-1">
                        {importData.tables.map((t, i) => (
                          <Badge key={i} variant="outline" className="font-mono text-xs">
                            {t.table_name}
                          </Badge>
                        ))}
                      </div>
                    </ScrollArea>
                  </div>
                )}
              </div>

              {existingModuleId && (
                <Alert>
                  <AlertCircle className="h-4 w-4" />
                  <AlertTitle>Módulo já existe</AlertTitle>
                  <AlertDescription>
                    Um módulo com o slug "{importData.module.slug}" já existe no sistema
                  </AlertDescription>
                </Alert>
              )}

              <div className="space-y-3">
                <Label>Modo de importação:</Label>
                <RadioGroup value={importMode} onValueChange={(v) => setImportMode(v as ImportMode)}>
                  <div className="flex items-center space-x-2">
                    <RadioGroupItem value="create_new" id="create_new" />
                    <Label htmlFor="create_new" className="font-normal">
                      Criar como novo módulo {existingModuleId && '(com slug diferente)'}
                    </Label>
                  </div>
                  {existingModuleId && (
                    <>
                      <div className="flex items-center space-x-2">
                        <RadioGroupItem value="update_existing" id="update_existing" />
                        <Label htmlFor="update_existing" className="font-normal">
                          Atualizar módulo existente (substituir tabelas e conexões)
                        </Label>
                      </div>
                      <div className="flex items-center space-x-2">
                        <RadioGroupItem value="tables_only" id="tables_only" />
                        <Label htmlFor="tables_only" className="font-normal">
                          Importar apenas tabelas e conexões (manter dados do módulo)
                        </Label>
                      </div>
                    </>
                  )}
                </RadioGroup>
              </div>
            </div>
          )}
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => { onOpenChange(false); resetState(); }}>
            Cancelar
          </Button>
          {parseError && (
            <Button onClick={resetState}>
              Tentar novamente
            </Button>
          )}
          {importData && (
            <Button onClick={handleImport} disabled={importing}>
              {importing && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
              Importar
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
