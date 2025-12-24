import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

Deno.serve(async (req) => {
  // Handle CORS preflight
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { tenant_id, api_key, environment, wallet_id } = await req.json();

    console.log('Saving Asaas config for tenant:', tenant_id);

    if (!tenant_id || !api_key) {
      console.error('Missing required fields:', { tenant_id: !!tenant_id, api_key: !!api_key });
      return new Response(
        JSON.stringify({ success: false, error: 'tenant_id e api_key são obrigatórios' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Create Supabase client with service role
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    // Test connection first
    const asaasBaseUrl = environment === 'production' 
      ? 'https://api.asaas.com/v3'
      : 'https://sandbox.asaas.com/api/v3';

    console.log('Testing Asaas connection at:', asaasBaseUrl);

    const testResponse = await fetch(`${asaasBaseUrl}/myAccount`, {
      headers: {
        'access_token': api_key,
        'Content-Type': 'application/json'
      }
    });

    if (!testResponse.ok) {
      const errorText = await testResponse.text();
      console.error('Asaas connection failed:', testResponse.status, errorText);
      return new Response(
        JSON.stringify({ success: false, error: 'Falha ao validar API Key do Asaas' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const accountData = await testResponse.json();
    console.log('Asaas account validated:', accountData.name || accountData.tradingName);

    // Save or update tenant integration
    const config = {
      api_key,
      environment,
      wallet_id: wallet_id || accountData.walletId || null,
      account_name: accountData.name || accountData.tradingName,
      account_email: accountData.email
    };

    const { data, error } = await supabase
      .from('tenant_integrations')
      .upsert({
        tenant_id,
        integration_name: 'asaas',
        is_enabled: true,
        config
      }, {
        onConflict: 'tenant_id,integration_name'
      })
      .select()
      .single();

    if (error) {
      console.error('Error saving tenant integration:', error);
      return new Response(
        JSON.stringify({ success: false, error: 'Erro ao salvar configuração: ' + error.message }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    console.log('Tenant integration saved successfully:', data.id);

    return new Response(
      JSON.stringify({ 
        success: true, 
        data: {
          id: data.id,
          account_name: config.account_name,
          wallet_id: config.wallet_id
        }
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );

  } catch (error: any) {
    console.error('Unexpected error:', error);
    return new Response(
      JSON.stringify({ success: false, error: error.message || 'Erro interno' }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
