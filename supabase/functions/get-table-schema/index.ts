import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

interface ColumnInfo {
  column_name: string;
  data_type: string;
  udt_name: string;
  is_nullable: string;
  column_default: string | null;
  character_maximum_length: number | null;
  numeric_precision: number | null;
  ordinal_position: number;
  is_primary_key: boolean;
  foreign_table_name: string | null;
  foreign_column_name: string | null;
}

Deno.serve(async (req) => {
  // Handle CORS preflight
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { table_name } = await req.json();

    if (!table_name) {
      return new Response(
        JSON.stringify({ error: 'table_name is required' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    console.log(`Fetching schema for table: ${table_name}`);

    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    
    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    // Query to get column information with constraints
    const { data: columns, error: columnsError } = await supabase.rpc('get_table_schema_info', {
      p_table_name: table_name
    });

    if (columnsError) {
      console.error('Error fetching columns via RPC, trying direct query:', columnsError);
      
      // Fallback: Query information_schema directly
      const { data: fallbackData, error: fallbackError } = await supabase
        .from('module_tables')
        .select('table_name')
        .eq('table_name', table_name)
        .limit(1);

      if (fallbackError) {
        throw fallbackError;
      }

      // Return minimal info if RPC doesn't exist
      return new Response(
        JSON.stringify({ 
          table_name,
          columns: [],
          constraints: [],
          message: 'Schema RPC function not available. Please run the migration to create it.'
        }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Query to get constraints
    const { data: constraints, error: constraintsError } = await supabase.rpc('get_table_constraints_info', {
      p_table_name: table_name
    });

    if (constraintsError) {
      console.log('Constraints RPC not available:', constraintsError.message);
    }

    console.log(`Found ${columns?.length || 0} columns for table ${table_name}`);

    return new Response(
      JSON.stringify({
        table_name,
        columns: columns || [],
        constraints: constraints || []
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );

  } catch (error) {
    console.error('Error:', error);
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    return new Response(
      JSON.stringify({ error: errorMessage }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
