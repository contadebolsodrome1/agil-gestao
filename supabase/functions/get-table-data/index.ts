import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

interface RequestBody {
  table_name: string;
  page?: number;
  page_size?: number;
  search?: string;
  order_by?: string;
  order_dir?: 'asc' | 'desc';
}

Deno.serve(async (req) => {
  // Handle CORS preflight
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    
    // Verify authentication
    const authHeader = req.headers.get('Authorization');
    if (!authHeader) {
      return new Response(
        JSON.stringify({ error: 'Missing authorization header' }),
        { status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const supabaseAuth = createClient(supabaseUrl, Deno.env.get('SUPABASE_ANON_KEY')!, {
      global: { headers: { Authorization: authHeader } }
    });

    const { data: { user }, error: authError } = await supabaseAuth.auth.getUser();
    if (authError || !user) {
      return new Response(
        JSON.stringify({ error: 'Unauthorized' }),
        { status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Check if user is super_admin
    const { data: roleData } = await supabaseAuth.from('user_roles').select('role').eq('user_id', user.id);
    const isSuperAdmin = roleData?.some(r => r.role === 'super_admin');
    
    if (!isSuperAdmin) {
      return new Response(
        JSON.stringify({ error: 'Forbidden: Super admin access required' }),
        { status: 403, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const body: RequestBody = await req.json();
    const { table_name, page = 1, page_size = 25, search, order_by, order_dir = 'asc' } = body;

    // Validate table_name (only allow alphanumeric and underscore)
    if (!table_name || !/^[a-zA-Z_][a-zA-Z0-9_]*$/.test(table_name)) {
      return new Response(
        JSON.stringify({ error: 'Invalid table name' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Use service role for data access
    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    // Get schema info to know columns
    const { data: schemaData } = await supabase.rpc('get_table_schema_info', { p_table_name: table_name });
    
    if (!schemaData || schemaData.length === 0) {
      return new Response(
        JSON.stringify({ error: 'Table not found or has no columns' }),
        { status: 404, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const columns = schemaData.map((col: any) => col.column_name);
    const textColumns = schemaData
      .filter((col: any) => ['text', 'varchar', 'character varying', 'name'].includes(col.data_type) || col.udt_name === 'text')
      .map((col: any) => col.column_name);

    // Build query
    let query = supabase.from(table_name).select('*', { count: 'exact' });

    // Apply search filter on text columns
    if (search && textColumns.length > 0) {
      const searchFilters = textColumns.map((col: string) => `${col}.ilike.%${search}%`).join(',');
      query = query.or(searchFilters);
    }

    // Apply ordering
    if (order_by && columns.includes(order_by)) {
      query = query.order(order_by, { ascending: order_dir === 'asc' });
    } else {
      // Default ordering by first column
      query = query.order(columns[0], { ascending: true });
    }

    // Apply pagination
    const from = (page - 1) * page_size;
    const to = from + page_size - 1;
    query = query.range(from, to);

    const { data, count, error } = await query;

    if (error) {
      console.error('Query error:', error);
      return new Response(
        JSON.stringify({ error: error.message }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    console.log(`Fetched ${data?.length} records from ${table_name}, total: ${count}`);

    return new Response(
      JSON.stringify({
        data: data || [],
        total: count || 0,
        page,
        page_size,
        columns,
        schema: schemaData
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );

  } catch (error: unknown) {
    console.error('Error:', error);
    const message = error instanceof Error ? error.message : 'Unknown error';
    return new Response(
      JSON.stringify({ error: message }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
