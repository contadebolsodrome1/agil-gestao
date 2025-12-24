import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

interface RequestBody {
  table_name: string;
  operation: 'read' | 'update' | 'delete';
  id: string;
  id_column?: string;
  data?: Record<string, any>;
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
    const { table_name, operation, id, id_column = 'id', data } = body;

    // Validate table_name
    if (!table_name || !/^[a-zA-Z_][a-zA-Z0-9_]*$/.test(table_name)) {
      return new Response(
        JSON.stringify({ error: 'Invalid table name' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Validate id_column
    if (!/^[a-zA-Z_][a-zA-Z0-9_]*$/.test(id_column)) {
      return new Response(
        JSON.stringify({ error: 'Invalid id column name' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Use service role for data access
    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    let result;
    
    switch (operation) {
      case 'read':
        result = await supabase
          .from(table_name)
          .select('*')
          .eq(id_column, id)
          .maybeSingle();
        break;

      case 'update':
        if (!data) {
          return new Response(
            JSON.stringify({ error: 'Data is required for update operation' }),
            { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
          );
        }
        result = await supabase
          .from(table_name)
          .update(data)
          .eq(id_column, id)
          .select()
          .maybeSingle();
        break;

      case 'delete':
        result = await supabase
          .from(table_name)
          .delete()
          .eq(id_column, id)
          .select()
          .maybeSingle();
        break;

      default:
        return new Response(
          JSON.stringify({ error: 'Invalid operation. Use: read, update, or delete' }),
          { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
    }

    if (result.error) {
      console.error('Operation error:', result.error);
      return new Response(
        JSON.stringify({ error: result.error.message }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    console.log(`${operation} operation on ${table_name} completed successfully`);

    return new Response(
      JSON.stringify({ data: result.data, operation }),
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
