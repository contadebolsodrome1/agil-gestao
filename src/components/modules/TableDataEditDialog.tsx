import { useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Switch } from '@/components/ui/switch';
import { 
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Loader2 } from 'lucide-react';
import { toast } from 'sonner';

interface ColumnSchema {
  column_name: string;
  data_type: string;
  is_nullable: string;
  column_default: string | null;
  is_primary_key: boolean;
}

interface TableDataEditDialogProps {
  tableName: string;
  record: Record<string, unknown>;
  schema: ColumnSchema[];
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSuccess: () => void;
}

export function TableDataEditDialog({ 
  tableName, 
  record, 
  schema, 
  open, 
  onOpenChange, 
  onSuccess 
}: TableDataEditDialogProps) {
  const [formData, setFormData] = useState<Record<string, unknown>>({ ...record });
  const [saving, setSaving] = useState(false);

  const getPrimaryKeyColumn = () => {
    const pk = schema.find(col => col.is_primary_key);
    return pk?.column_name || 'id';
  };

  const handleSubmit = async () => {
    setSaving(true);
    try {
      const pkColumn = getPrimaryKeyColumn();
      
      // Build update data excluding primary key and system columns
      const updateData: Record<string, unknown> = {};
      for (const [key, value] of Object.entries(formData)) {
        if (key !== pkColumn && key !== 'created_at') {
          updateData[key] = value;
        }
      }

      const { data: response, error } = await supabase.functions.invoke('update-table-data', {
        body: {
          table_name: tableName,
          operation: 'update',
          id: record[pkColumn],
          id_column: pkColumn,
          data: updateData
        }
      });

      if (error) throw error;
      if (response.error) throw new Error(response.error);

      toast.success('Registro atualizado com sucesso');
      onSuccess();
    } catch (err) {
      console.error('Error updating record:', err);
      toast.error('Erro ao atualizar registro');
    } finally {
      setSaving(false);
    }
  };

  const renderField = (col: ColumnSchema) => {
    const value = formData[col.column_name];
    const isReadOnly = col.is_primary_key || col.column_name === 'created_at';
    
    // Determine field type based on data_type
    const dataType = col.data_type.toLowerCase();
    
    if (dataType === 'boolean') {
      return (
        <div className="flex items-center gap-2">
          <Switch
            checked={Boolean(value)}
            onCheckedChange={(checked) => 
              setFormData(prev => ({ ...prev, [col.column_name]: checked }))
            }
            disabled={isReadOnly}
          />
          <span className="text-sm text-muted-foreground">
            {value ? 'Sim' : 'Não'}
          </span>
        </div>
      );
    }

    if (dataType === 'jsonb' || dataType === 'json' || dataType === 'array') {
      return (
        <Textarea
          value={typeof value === 'object' ? JSON.stringify(value, null, 2) : String(value || '')}
          onChange={(e) => {
            try {
              const parsed = JSON.parse(e.target.value);
              setFormData(prev => ({ ...prev, [col.column_name]: parsed }));
            } catch {
              setFormData(prev => ({ ...prev, [col.column_name]: e.target.value }));
            }
          }}
          rows={4}
          disabled={isReadOnly}
          className="font-mono text-sm"
        />
      );
    }

    if (dataType === 'text' && String(value || '').length > 100) {
      return (
        <Textarea
          value={String(value || '')}
          onChange={(e) => 
            setFormData(prev => ({ ...prev, [col.column_name]: e.target.value }))
          }
          rows={3}
          disabled={isReadOnly}
        />
      );
    }

    if (dataType.includes('int') || dataType === 'numeric' || dataType === 'real' || dataType === 'double precision') {
      return (
        <Input
          type="number"
          value={value !== null && value !== undefined ? String(value) : ''}
          onChange={(e) => {
            const numValue = e.target.value === '' ? null : Number(e.target.value);
            setFormData(prev => ({ ...prev, [col.column_name]: numValue }));
          }}
          disabled={isReadOnly}
          step={dataType === 'numeric' || dataType === 'real' || dataType === 'double precision' ? '0.01' : '1'}
        />
      );
    }

    if (dataType.includes('timestamp') || dataType === 'date') {
      return (
        <Input
          type="datetime-local"
          value={value ? new Date(String(value)).toISOString().slice(0, 16) : ''}
          onChange={(e) => 
            setFormData(prev => ({ ...prev, [col.column_name]: e.target.value ? new Date(e.target.value).toISOString() : null }))
          }
          disabled={isReadOnly}
        />
      );
    }

    return (
      <Input
        value={String(value ?? '')}
        onChange={(e) => 
          setFormData(prev => ({ ...prev, [col.column_name]: e.target.value || null }))
        }
        disabled={isReadOnly}
      />
    );
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[90vh] flex flex-col">
        <DialogHeader>
          <DialogTitle>Editar Registro</DialogTitle>
          <DialogDescription>
            Modifique os campos e clique em salvar
          </DialogDescription>
        </DialogHeader>
        
        <ScrollArea className="flex-1 max-h-[60vh] pr-4">
          <div className="space-y-4">
            {schema.map((col) => (
              <div key={col.column_name} className="space-y-2">
                <Label className="flex items-center gap-2">
                  {col.column_name}
                  {col.is_primary_key && (
                    <span className="text-xs bg-primary/10 text-primary px-2 py-0.5 rounded">PK</span>
                  )}
                  {col.is_nullable === 'NO' && !col.is_primary_key && (
                    <span className="text-xs text-destructive">*</span>
                  )}
                  <span className="text-xs text-muted-foreground ml-auto">{col.data_type}</span>
                </Label>
                {renderField(col)}
              </div>
            ))}
          </div>
        </ScrollArea>

        <DialogFooter className="pt-4 border-t">
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancelar
          </Button>
          <Button onClick={handleSubmit} disabled={saving}>
            {saving && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
            Salvar
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
