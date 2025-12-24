import { useState, useEffect, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { 
  Table, 
  TableBody, 
  TableCell, 
  TableHead, 
  TableHeader, 
  TableRow 
} from '@/components/ui/table';
import { 
  Dialog,
  DialogContent,
  DialogDescription,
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
import { Badge } from '@/components/ui/badge';
import { ScrollArea, ScrollBar } from '@/components/ui/scroll-area';
import { 
  Loader2, 
  RefreshCw, 
  Search, 
  ChevronLeft, 
  ChevronRight, 
  Eye, 
  Pencil, 
  Trash2,
  X,
  Wifi,
  WifiOff
} from 'lucide-react';
import { toast } from 'sonner';
import { TableDataEditDialog } from './TableDataEditDialog';

interface ColumnSchema {
  column_name: string;
  data_type: string;
  is_nullable: string;
  column_default: string | null;
  is_primary_key: boolean;
}

interface TableDataViewerProps {
  tableName: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function TableDataViewer({ tableName, open, onOpenChange }: TableDataViewerProps) {
  const [loading, setLoading] = useState(true);
  const [data, setData] = useState<Record<string, unknown>[]>([]);
  const [columns, setColumns] = useState<string[]>([]);
  const [schema, setSchema] = useState<ColumnSchema[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [pageSize] = useState(25);
  const [search, setSearch] = useState('');
  const [searchInput, setSearchInput] = useState('');
  const [orderBy, setOrderBy] = useState<string | null>(null);
  const [orderDir, setOrderDir] = useState<'asc' | 'desc'>('asc');
  
  const [viewRecord, setViewRecord] = useState<Record<string, unknown> | null>(null);
  const [editRecord, setEditRecord] = useState<Record<string, unknown> | null>(null);
  const [deleteRecord, setDeleteRecord] = useState<Record<string, unknown> | null>(null);
  const [deleting, setDeleting] = useState(false);
  
  // Realtime status
  const [realtimeStatus, setRealtimeStatus] = useState<'connecting' | 'connected' | 'disconnected'>('disconnected');

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const { data: response, error } = await supabase.functions.invoke('get-table-data', {
        body: {
          table_name: tableName,
          page,
          page_size: pageSize,
          search: search || undefined,
          order_by: orderBy || undefined,
          order_dir: orderDir
        }
      });

      if (error) throw error;
      if (response.error) throw new Error(response.error);

      setData(response.data || []);
      setColumns(response.columns || []);
      setSchema(response.schema || []);
      setTotal(response.total || 0);
    } catch (err) {
      console.error('Error fetching table data:', err);
      toast.error('Erro ao carregar dados da tabela');
    } finally {
      setLoading(false);
    }
  }, [tableName, page, pageSize, search, orderBy, orderDir]);

  // Fetch data on mount and when dependencies change
  useEffect(() => {
    if (open && tableName) {
      fetchData();
    }
  }, [open, tableName, fetchData]);

  // Reset state when dialog opens
  useEffect(() => {
    if (open) {
      setPage(1);
      setSearch('');
      setSearchInput('');
      setOrderBy(null);
      setOrderDir('asc');
    }
  }, [open, tableName]);

  // Supabase Realtime subscription
  useEffect(() => {
    if (!open || !tableName) {
      setRealtimeStatus('disconnected');
      return;
    }

    setRealtimeStatus('connecting');

    const channel = supabase
      .channel(`table-changes-${tableName}`)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: tableName
        },
        (payload) => {
          console.log('Realtime event:', payload);
          fetchData();
          
          const eventLabels: Record<string, string> = {
            INSERT: 'Novo registro adicionado',
            UPDATE: 'Registro atualizado',
            DELETE: 'Registro removido'
          };
          toast.info(eventLabels[payload.eventType] || 'Dados atualizados');
        }
      )
      .subscribe((status) => {
        if (status === 'SUBSCRIBED') {
          setRealtimeStatus('connected');
        } else if (status === 'CLOSED' || status === 'CHANNEL_ERROR') {
          setRealtimeStatus('disconnected');
        }
      });

    return () => {
      supabase.removeChannel(channel);
      setRealtimeStatus('disconnected');
    };
  }, [open, tableName, fetchData]);

  const handleSearch = () => {
    setPage(1);
    setSearch(searchInput);
  };

  const handleSort = (column: string) => {
    if (orderBy === column) {
      setOrderDir(prev => prev === 'asc' ? 'desc' : 'asc');
    } else {
      setOrderBy(column);
      setOrderDir('asc');
    }
  };

  const getPrimaryKeyColumn = () => {
    const pk = schema.find(col => col.is_primary_key);
    return pk?.column_name || 'id';
  };

  const handleDelete = async () => {
    if (!deleteRecord) return;
    
    setDeleting(true);
    try {
      const pkColumn = getPrimaryKeyColumn();
      const { data: response, error } = await supabase.functions.invoke('update-table-data', {
        body: {
          table_name: tableName,
          operation: 'delete',
          id: deleteRecord[pkColumn],
          id_column: pkColumn
        }
      });

      if (error) throw error;
      if (response.error) throw new Error(response.error);

      toast.success('Registro excluído com sucesso');
      setDeleteRecord(null);
      fetchData();
    } catch (err) {
      console.error('Error deleting record:', err);
      toast.error('Erro ao excluir registro');
    } finally {
      setDeleting(false);
    }
  };

  const handleEditSuccess = () => {
    setEditRecord(null);
    fetchData();
  };

  const formatValue = (value: unknown): string => {
    if (value === null || value === undefined) return '-';
    if (typeof value === 'boolean') return value ? 'Sim' : 'Não';
    if (typeof value === 'object') return JSON.stringify(value);
    const str = String(value);
    return str.length > 50 ? str.substring(0, 50) + '...' : str;
  };

  const totalPages = Math.ceil(total / pageSize);

  return (
    <>
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="max-w-[95vw] w-full max-h-[90vh] flex flex-col">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <span className="font-mono">{tableName}</span>
              <Badge variant="secondary">{total} registros</Badge>
              {realtimeStatus === 'connected' ? (
                <Badge variant="outline" className="gap-1 text-green-600 border-green-600">
                  <Wifi className="h-3 w-3" />
                  Live
                </Badge>
              ) : realtimeStatus === 'connecting' ? (
                <Badge variant="outline" className="gap-1 text-yellow-600 border-yellow-600">
                  <Loader2 className="h-3 w-3 animate-spin" />
                  Conectando
                </Badge>
              ) : (
                <Badge variant="outline" className="gap-1 text-muted-foreground">
                  <WifiOff className="h-3 w-3" />
                  Offline
                </Badge>
              )}
            </DialogTitle>
            <DialogDescription>
              Visualize e gerencie os dados desta tabela
            </DialogDescription>
          </DialogHeader>

          <div className="flex items-center gap-2 py-2">
            <div className="flex-1 flex items-center gap-2">
              <div className="relative flex-1 max-w-md">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Buscar..."
                  value={searchInput}
                  onChange={(e) => setSearchInput(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && handleSearch()}
                  className="pl-9"
                />
              </div>
              <Button variant="secondary" size="sm" onClick={handleSearch}>
                Buscar
              </Button>
              {search && (
                <Button 
                  variant="ghost" 
                  size="sm"
                  onClick={() => { setSearch(''); setSearchInput(''); }}
                >
                  <X className="h-4 w-4" />
                </Button>
              )}
            </div>
            <Button variant="outline" size="sm" onClick={fetchData} disabled={loading}>
              <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
            </Button>
          </div>

          <div className="flex-1 min-h-0">
            <ScrollArea className="h-[50vh] border rounded-md">
              <Table>
                <TableHeader>
                  <TableRow>
                    {columns.map((col) => (
                      <TableHead 
                        key={col} 
                        className="cursor-pointer hover:bg-muted/50 whitespace-nowrap"
                        onClick={() => handleSort(col)}
                      >
                        <span className="flex items-center gap-1">
                          {col}
                          {orderBy === col && (
                            <span className="text-xs">
                              {orderDir === 'asc' ? '↑' : '↓'}
                            </span>
                          )}
                        </span>
                      </TableHead>
                    ))}
                    <TableHead className="w-[120px] sticky right-0 bg-background">Ações</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {loading ? (
                    <TableRow>
                      <TableCell colSpan={columns.length + 1} className="text-center py-8">
                        <Loader2 className="h-6 w-6 animate-spin mx-auto" />
                      </TableCell>
                    </TableRow>
                  ) : data.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={columns.length + 1} className="text-center py-8 text-muted-foreground">
                        Nenhum registro encontrado
                      </TableCell>
                    </TableRow>
                  ) : (
                    data.map((row, idx) => (
                      <TableRow key={idx}>
                        {columns.map((col) => (
                          <TableCell key={col} className="whitespace-nowrap max-w-[200px] truncate">
                            {formatValue(row[col])}
                          </TableCell>
                        ))}
                        <TableCell className="sticky right-0 bg-background">
                          <div className="flex items-center gap-1">
                            <Button 
                              variant="ghost" 
                              size="icon" 
                              className="h-8 w-8"
                              onClick={() => setViewRecord(row)}
                            >
                              <Eye className="h-4 w-4" />
                            </Button>
                            <Button 
                              variant="ghost" 
                              size="icon" 
                              className="h-8 w-8"
                              onClick={() => setEditRecord(row)}
                            >
                              <Pencil className="h-4 w-4" />
                            </Button>
                            <Button 
                              variant="ghost" 
                              size="icon" 
                              className="h-8 w-8 text-destructive hover:text-destructive"
                              onClick={() => setDeleteRecord(row)}
                            >
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
              <ScrollBar orientation="horizontal" />
            </ScrollArea>
          </div>

          <div className="flex items-center justify-between pt-2 border-t">
            <p className="text-sm text-muted-foreground">
              Mostrando {((page - 1) * pageSize) + 1} - {Math.min(page * pageSize, total)} de {total}
            </p>
            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                disabled={page <= 1 || loading}
                onClick={() => setPage(p => p - 1)}
              >
                <ChevronLeft className="h-4 w-4" />
              </Button>
              <span className="text-sm">
                Página {page} de {totalPages || 1}
              </span>
              <Button
                variant="outline"
                size="sm"
                disabled={page >= totalPages || loading}
                onClick={() => setPage(p => p + 1)}
              >
                <ChevronRight className="h-4 w-4" />
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* View Record Dialog */}
      <Dialog open={!!viewRecord} onOpenChange={() => setViewRecord(null)}>
        <DialogContent className="max-w-2xl max-h-[80vh]">
          <DialogHeader>
            <DialogTitle>Detalhes do Registro</DialogTitle>
          </DialogHeader>
          <ScrollArea className="max-h-[60vh]">
            <div className="space-y-3">
              {viewRecord && Object.entries(viewRecord).map(([key, value]) => (
                <div key={key} className="grid grid-cols-3 gap-2 border-b pb-2">
                  <span className="font-medium text-muted-foreground">{key}</span>
                  <pre className="col-span-2 whitespace-pre-wrap break-all text-sm">
                    {value === null ? 'null' : typeof value === 'object' ? JSON.stringify(value, null, 2) : String(value)}
                  </pre>
                </div>
              ))}
            </div>
          </ScrollArea>
        </DialogContent>
      </Dialog>

      {/* Edit Record Dialog */}
      {editRecord && (
        <TableDataEditDialog
          tableName={tableName}
          record={editRecord}
          schema={schema}
          open={!!editRecord}
          onOpenChange={() => setEditRecord(null)}
          onSuccess={handleEditSuccess}
        />
      )}

      {/* Delete Confirmation Dialog */}
      <AlertDialog open={!!deleteRecord} onOpenChange={() => setDeleteRecord(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Excluir Registro</AlertDialogTitle>
            <AlertDialogDescription>
              Tem certeza que deseja excluir este registro? Esta ação não pode ser desfeita.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              onClick={handleDelete}
              disabled={deleting}
            >
              {deleting ? <Loader2 className="h-4 w-4 animate-spin" /> : 'Excluir'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
