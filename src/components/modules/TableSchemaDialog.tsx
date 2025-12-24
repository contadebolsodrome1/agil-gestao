import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Badge } from '@/components/ui/badge';
import { Loader2, Key, ArrowRight, AlertCircle } from 'lucide-react';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';

interface ColumnInfo {
  column_name: string;
  data_type: string;
  udt_name: string;
  is_nullable: string;
  column_default: string | null;
  is_primary_key: boolean;
  foreign_table_name: string | null;
  foreign_column_name: string | null;
}

interface ConstraintInfo {
  constraint_name: string;
  constraint_type: string;
  column_name: string;
  foreign_table_name: string | null;
  foreign_column_name: string | null;
}

interface TableSchemaDialogProps {
  tableName: string | null;
  open: boolean;
  onClose: () => void;
}

export function TableSchemaDialog({ tableName, open, onClose }: TableSchemaDialogProps) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [columns, setColumns] = useState<ColumnInfo[]>([]);
  const [constraints, setConstraints] = useState<ConstraintInfo[]>([]);

  useEffect(() => {
    if (open && tableName) {
      fetchSchema();
    }
  }, [open, tableName]);

  const fetchSchema = async () => {
    if (!tableName) return;
    
    setLoading(true);
    setError(null);
    
    try {
      const { data, error } = await supabase.functions.invoke('get-table-schema', {
        body: { table_name: tableName }
      });

      if (error) throw error;
      
      setColumns(data.columns || []);
      setConstraints(data.constraints || []);
      
      if (data.message) {
        setError(data.message);
      }
    } catch (err: any) {
      console.error('Error fetching schema:', err);
      setError(err.message || 'Erro ao buscar schema');
    } finally {
      setLoading(false);
    }
  };

  const getTypeBadgeColor = (type: string) => {
    const typeColors: Record<string, string> = {
      uuid: 'bg-purple-500/10 text-purple-600',
      text: 'bg-green-500/10 text-green-600',
      integer: 'bg-blue-500/10 text-blue-600',
      bigint: 'bg-blue-500/10 text-blue-600',
      numeric: 'bg-amber-500/10 text-amber-600',
      boolean: 'bg-pink-500/10 text-pink-600',
      timestamp: 'bg-cyan-500/10 text-cyan-600',
      timestamptz: 'bg-cyan-500/10 text-cyan-600',
      date: 'bg-teal-500/10 text-teal-600',
      jsonb: 'bg-orange-500/10 text-orange-600',
      json: 'bg-orange-500/10 text-orange-600',
      'ARRAY': 'bg-indigo-500/10 text-indigo-600',
    };
    return typeColors[type] || 'bg-muted text-muted-foreground';
  };

  const formatDefault = (defaultValue: string | null) => {
    if (!defaultValue) return '-';
    // Simplify common defaults
    if (defaultValue.includes('gen_random_uuid')) return 'uuid()';
    if (defaultValue.includes('now()')) return 'now()';
    if (defaultValue.length > 30) return defaultValue.substring(0, 27) + '...';
    return defaultValue;
  };

  return (
    <Dialog open={open} onOpenChange={(isOpen) => !isOpen && onClose()}>
      <DialogContent className="max-w-4xl max-h-[80vh] overflow-hidden flex flex-col">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <span>Schema:</span>
            <code className="text-primary">{tableName}</code>
          </DialogTitle>
          <DialogDescription>
            Estrutura da tabela no banco de dados
          </DialogDescription>
        </DialogHeader>

        <div className="flex-1 overflow-auto">
          {loading ? (
            <div className="flex items-center justify-center py-12">
              <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
            </div>
          ) : error && columns.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-12 text-muted-foreground">
              <AlertCircle className="h-12 w-12 mb-4 opacity-50" />
              <p className="text-center">{error}</p>
            </div>
          ) : (
            <div className="space-y-6">
              {/* Columns Table */}
              <div className="rounded-md border">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead className="w-[200px]">Coluna</TableHead>
                      <TableHead className="w-[120px]">Tipo</TableHead>
                      <TableHead className="w-[80px] text-center">Nullable</TableHead>
                      <TableHead className="w-[150px]">Default</TableHead>
                      <TableHead className="w-[60px] text-center">PK</TableHead>
                      <TableHead>FK</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {columns.length > 0 ? (
                      columns.map((col) => (
                        <TableRow key={col.column_name}>
                          <TableCell className="font-mono font-medium">
                            <div className="flex items-center gap-2">
                              {col.is_primary_key && (
                                <Key className="h-4 w-4 text-amber-500" />
                              )}
                              {col.column_name}
                            </div>
                          </TableCell>
                          <TableCell>
                            <span className={`px-2 py-1 rounded text-xs font-medium ${getTypeBadgeColor(col.udt_name || col.data_type)}`}>
                              {col.udt_name || col.data_type}
                            </span>
                          </TableCell>
                          <TableCell className="text-center">
                            <Badge variant={col.is_nullable === 'YES' ? 'outline' : 'secondary'}>
                              {col.is_nullable === 'YES' ? 'NULL' : 'NOT NULL'}
                            </Badge>
                          </TableCell>
                          <TableCell className="font-mono text-xs text-muted-foreground">
                            {formatDefault(col.column_default)}
                          </TableCell>
                          <TableCell className="text-center">
                            {col.is_primary_key && (
                              <span className="text-amber-500">✓</span>
                            )}
                          </TableCell>
                          <TableCell>
                            {col.foreign_table_name && (
                              <div className="flex items-center gap-1 text-sm">
                                <ArrowRight className="h-3 w-3 text-muted-foreground" />
                                <code className="text-primary">
                                  {col.foreign_table_name}.{col.foreign_column_name}
                                </code>
                              </div>
                            )}
                          </TableCell>
                        </TableRow>
                      ))
                    ) : (
                      <TableRow>
                        <TableCell colSpan={6} className="text-center text-muted-foreground py-8">
                          Nenhuma coluna encontrada
                        </TableCell>
                      </TableRow>
                    )}
                  </TableBody>
                </Table>
              </div>

              {/* Constraints Section */}
              {constraints.length > 0 && (
                <div className="space-y-2">
                  <h4 className="font-medium text-sm text-muted-foreground">Constraints</h4>
                  <div className="space-y-1">
                    {constraints.map((constraint, idx) => (
                      <div key={idx} className="flex items-center gap-2 text-sm p-2 rounded bg-muted/50">
                        <Badge variant="outline" className="text-xs">
                          {constraint.constraint_type}
                        </Badge>
                        <span className="font-mono">{constraint.constraint_name}</span>
                        {constraint.foreign_table_name && (
                          <>
                            <ArrowRight className="h-3 w-3" />
                            <span className="text-primary font-mono">
                              {constraint.foreign_table_name}.{constraint.foreign_column_name}
                            </span>
                          </>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
