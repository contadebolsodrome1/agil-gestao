import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    // Fetch Asaas integration config
    const { data: integration, error: integrationError } = await supabase
      .from('integrations')
      .select('config, is_enabled')
      .eq('name', 'asaas')
      .single();

    if (integrationError || !integration) {
      console.error('Asaas integration not found:', integrationError);
      return new Response(
        JSON.stringify({ error: 'Asaas integration not configured' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    if (!integration.is_enabled) {
      return new Response(
        JSON.stringify({ error: 'Asaas integration is disabled' }),
        { status: 403, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const config = integration.config as Record<string, string>;
    const apiKey = config.api_key;
    const environment = config.environment || 'sandbox';

    if (!apiKey) {
      return new Response(
        JSON.stringify({ error: 'API key not configured' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const baseUrl = environment === 'production'
      ? 'https://api.asaas.com/v3'
      : 'https://sandbox.asaas.com/api/v3';

    // Fetch balance from Asaas
    console.log('Fetching balance from Asaas...');
    const balanceResponse = await fetch(`${baseUrl}/finance/balance`, {
      method: 'GET',
      headers: {
        'accept': 'application/json',
        'access_token': apiKey
      }
    });

    let balance = null;
    if (balanceResponse.ok) {
      balance = await balanceResponse.json();
      console.log('Balance fetched:', balance);
    } else {
      console.error('Error fetching balance:', balanceResponse.status);
    }

    // Fetch payment statistics from Asaas
    console.log('Fetching payment statistics...');
    const statsResponse = await fetch(`${baseUrl}/finance/payment/statistics`, {
      method: 'GET',
      headers: {
        'accept': 'application/json',
        'access_token': apiKey
      }
    });

    let statistics = null;
    if (statsResponse.ok) {
      statistics = await statsResponse.json();
      console.log('Statistics fetched:', statistics);
    } else {
      console.error('Error fetching statistics:', statsResponse.status);
    }

    // Fetch recent payments from Asaas (last 30)
    console.log('Fetching recent payments...');
    const paymentsResponse = await fetch(`${baseUrl}/payments?limit=30&order=desc`, {
      method: 'GET',
      headers: {
        'accept': 'application/json',
        'access_token': apiKey
      }
    });

    let recentPayments = [];
    if (paymentsResponse.ok) {
      const paymentsData = await paymentsResponse.json();
      recentPayments = paymentsData.data || [];
      console.log('Recent payments fetched:', recentPayments.length);
    } else {
      console.error('Error fetching payments:', paymentsResponse.status);
    }

    // Calculate monthly summary from local database
    const startOfMonth = new Date();
    startOfMonth.setDate(1);
    startOfMonth.setHours(0, 0, 0, 0);

    const { data: monthlyPayments, error: monthlyError } = await supabase
      .from('payments')
      .select('value, status')
      .gte('created_at', startOfMonth.toISOString());

    let monthlyRevenue = 0;
    let monthlyPending = 0;
    let monthlyOverdue = 0;
    let paymentsCount = 0;

    if (!monthlyError && monthlyPayments) {
      monthlyPayments.forEach((p: { value: number; status: string }) => {
        if (p.status === 'RECEIVED' || p.status === 'CONFIRMED') {
          monthlyRevenue += Number(p.value);
        } else if (p.status === 'PENDING') {
          monthlyPending += Number(p.value);
        } else if (p.status === 'OVERDUE') {
          monthlyOverdue += Number(p.value);
        }
        paymentsCount++;
      });
    }

    return new Response(
      JSON.stringify({
        success: true,
        balance,
        statistics,
        recentPayments,
        monthly: {
          revenue: monthlyRevenue,
          pending: monthlyPending,
          overdue: monthlyOverdue,
          count: paymentsCount
        }
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );

  } catch (error: unknown) {
    console.error('Error fetching Asaas dashboard:', error);
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    return new Response(
      JSON.stringify({ error: 'Internal server error', details: errorMessage }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
