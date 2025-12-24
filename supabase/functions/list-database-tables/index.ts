import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

interface TableInfo {
  table_name: string;
  row_count: number;
  is_already_linked: boolean;
  linked_module_name: string | null;
}

Deno.serve(async (req) => {
  // Handle CORS preflight requests
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    
    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    console.log('Fetching database tables...');

    // Get already linked tables with their module names
    const { data: linkedTables, error: linkedError } = await supabase
      .from('module_tables')
      .select(`
        table_name,
        modules (name)
      `);

    if (linkedError) {
      console.error('Error fetching linked tables:', linkedError);
      throw linkedError;
    }

    // Create a map of linked tables
    const linkedMap = new Map<string, string>();
    // deno-lint-ignore no-explicit-any
    linkedTables?.forEach((lt: any) => {
      const moduleName = lt.modules?.name || 'Módulo desconhecido';
      linkedMap.set(lt.table_name, moduleName);
    });

    // List of known public tables (from the schema)
    const knownTables = [
      'asaas_customers',
      'audit_logs',
      'integrations',
      'module_connections',
      'module_tables',
      'modules',
      'payments',
      'plan_modules',
      'plans',
      'profiles',
      'tenant_integrations',
      'tenant_users',
      'tenants',
      'user_roles'
    ];

    // System/meta tables to exclude from selection
    const systemTables = ['module_connections', 'module_tables', 'plan_modules'];

    const tables: TableInfo[] = knownTables
      .filter(name => !systemTables.includes(name))
      .map(table_name => ({
        table_name,
        row_count: 0,
        is_already_linked: linkedMap.has(table_name),
        linked_module_name: linkedMap.get(table_name) || null
      }))
      .sort((a, b) => a.table_name.localeCompare(b.table_name));

    console.log(`Found ${tables.length} available tables, ${linkedMap.size} already linked`);

    return new Response(
      JSON.stringify({ tables }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );

  } catch (error: unknown) {
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    console.error('Error in list-database-tables:', errorMessage);
    return new Response(
      JSON.stringify({ error: errorMessage }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
