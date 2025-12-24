import { useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Download, Loader2 } from 'lucide-react';
import { toast } from 'sonner';

interface Module {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  icon: string | null;
  price: number | null;
  is_active: boolean | null;
}

interface ModuleTable {
  table_name: string;
  table_type: string;
  description: string | null;
}

interface ModuleConnection {
  target_module_slug: string;
  connection_type: string;
  description: string | null;
}

interface ExportData {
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
  tables: ModuleTable[];
  connections: ModuleConnection[];
}

interface ModuleExportButtonProps {
  module: Module;
  variant?: 'default' | 'outline' | 'ghost';
  size?: 'default' | 'sm' | 'icon';
}

export function ModuleExportButton({ module, variant = 'outline', size = 'sm' }: ModuleExportButtonProps) {
  const [exporting, setExporting] = useState(false);

  const handleExport = async () => {
    setExporting(true);
    try {
      // Fetch tables
      const { data: tablesData, error: tablesError } = await supabase
        .from('module_tables')
        .select('table_name, table_type, description')
        .eq('module_id', module.id);

      if (tablesError) throw tablesError;

      // Fetch connections (only outgoing)
      const { data: connectionsData, error: connectionsError } = await supabase
        .from('module_connections')
        .select('target_module_id, connection_type, description')
        .eq('source_module_id', module.id);

      if (connectionsError) throw connectionsError;

      // Get target module slugs
      let connections: ModuleConnection[] = [];
      if (connectionsData && connectionsData.length > 0) {
        const targetIds = connectionsData.map(c => c.target_module_id);
        const { data: modulesData } = await supabase
          .from('modules')
          .select('id, slug')
          .in('id', targetIds);

        const slugMap = new Map(modulesData?.map(m => [m.id, m.slug]) || []);
        
        connections = connectionsData.map(conn => ({
          target_module_slug: slugMap.get(conn.target_module_id) || 'unknown',
          connection_type: conn.connection_type,
          description: conn.description
        }));
      }

      const exportData: ExportData = {
        version: '1.0',
        exported_at: new Date().toISOString(),
        module: {
          name: module.name,
          slug: module.slug,
          description: module.description,
          icon: module.icon,
          price: module.price,
          is_active: module.is_active
        },
        tables: (tablesData || []).map(t => ({
          table_name: t.table_name,
          table_type: t.table_type,
          description: t.description
        })),
        connections
      };

      // Download JSON
      const blob = new Blob([JSON.stringify(exportData, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `modulo-${module.slug}-${new Date().toISOString().split('T')[0]}.json`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);

      toast.success('Módulo exportado com sucesso');
    } catch (err) {
      console.error('Error exporting module:', err);
      toast.error('Erro ao exportar módulo');
    } finally {
      setExporting(false);
    }
  };

  return (
    <Button variant={variant} size={size} onClick={handleExport} disabled={exporting}>
      {exporting ? (
        <Loader2 className="h-4 w-4 animate-spin" />
      ) : (
        <>
          <Download className="h-4 w-4 mr-2" />
          Exportar
        </>
      )}
    </Button>
  );
}
