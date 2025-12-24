import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

const ASAAS_URLS = {
  sandbox: 'https://sandbox.asaas.com/api',
  production: 'https://api.asaas.com'
};

serve(async (req) => {
  // Handle CORS preflight requests
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { api_key, environment } = await req.json();

    if (!api_key) {
      console.error('Missing API key');
      return new Response(
        JSON.stringify({ success: false, error: 'API Key é obrigatória' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const baseUrl = environment === 'production' ? ASAAS_URLS.production : ASAAS_URLS.sandbox;
    console.log(`Testing connection to Asaas ${environment} environment: ${baseUrl}`);

    // Test connection by fetching account info
    const response = await fetch(`${baseUrl}/v3/myAccount`, {
      method: 'GET',
      headers: {
        'access_token': api_key,
        'Content-Type': 'application/json'
      }
    });

    const data = await response.json();
    console.log('Asaas API response status:', response.status);

    if (!response.ok) {
      console.error('Asaas API error:', data);
      return new Response(
        JSON.stringify({ 
          success: false, 
          error: data.errors?.[0]?.description || 'Falha na autenticação com a API do Asaas',
          status: response.status
        }),
        { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    console.log('Asaas connection successful for account:', data.name);

    return new Response(
      JSON.stringify({ 
        success: true, 
        account: {
          name: data.name,
          email: data.email,
          company: data.company,
          tradingName: data.tradingName,
          cpfCnpj: data.cpfCnpj
        },
        environment 
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );

  } catch (error) {
    console.error('Error testing Asaas connection:', error);
    return new Response(
      JSON.stringify({ success: false, error: 'Erro interno ao testar conexão' }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
