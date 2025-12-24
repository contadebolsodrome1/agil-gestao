import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type, asaas-access-token',
};

serve(async (req) => {
  // Handle CORS preflight requests
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    // Get the Supabase client
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    // Get webhook auth token from Asaas header
    const asaasToken = req.headers.get('asaas-access-token');
    console.log('Received webhook request from Asaas');

    // Fetch the Asaas integration config to validate the token
    const { data: integration, error: integrationError } = await supabase
      .from('integrations')
      .select('config, is_enabled')
      .eq('name', 'asaas')
      .single();

    if (integrationError) {
      console.error('Error fetching Asaas integration:', integrationError);
      return new Response(
        JSON.stringify({ error: 'Integration not found' }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    if (!integration.is_enabled) {
      console.warn('Asaas integration is disabled');
      return new Response(
        JSON.stringify({ error: 'Integration disabled' }),
        { status: 403, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const config = integration.config as Record<string, string>;
    const expectedToken = config.webhook_auth_token;

    // Validate the webhook token if configured
    if (expectedToken && asaasToken !== expectedToken) {
      console.error('Invalid webhook token');
      return new Response(
        JSON.stringify({ error: 'Unauthorized' }),
        { status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Parse the webhook payload
    const payload = await req.json();
    console.log('Webhook event received:', payload.event);
    console.log('Payment data:', JSON.stringify(payload.payment || payload, null, 2));

    const event = payload.event;
    const payment = payload.payment;

    // Log the webhook event for audit
    await supabase.from('audit_logs').insert({
      action: 'ASAAS_WEBHOOK',
      entity_type: 'payment',
      entity_id: payment?.id || null,
      new_values: {
        event,
        payment_id: payment?.id,
        customer: payment?.customer,
        value: payment?.value,
        status: payment?.status,
        billing_type: payment?.billingType,
        due_date: payment?.dueDate
      }
    });

    // Handle payment events - save/update in payments table
    if (payment) {
      const paymentData = {
        asaas_id: payment.id,
        customer_id: payment.customer,
        customer_name: payment.customerName || null,
        description: payment.description || null,
        value: payment.value,
        net_value: payment.netValue || null,
        billing_type: payment.billingType,
        status: payment.status,
        due_date: payment.dueDate,
        payment_date: payment.paymentDate || payment.confirmedDate || null,
        invoice_url: payment.invoiceUrl || null,
        updated_at: new Date().toISOString()
      };

      // Check if payment exists
      const { data: existingPayment } = await supabase
        .from('payments')
        .select('id')
        .eq('asaas_id', payment.id)
        .maybeSingle();

      if (existingPayment) {
        // Update existing payment
        const { error: updateError } = await supabase
          .from('payments')
          .update(paymentData)
          .eq('asaas_id', payment.id);

        if (updateError) {
          console.error('Error updating payment:', updateError);
        } else {
          console.log('Payment updated:', payment.id);
        }
      } else {
        // Insert new payment
        const { error: insertError } = await supabase
          .from('payments')
          .insert({
            ...paymentData,
            created_at: new Date().toISOString()
          });

        if (insertError) {
          console.error('Error inserting payment:', insertError);
        } else {
          console.log('Payment created:', payment.id);
        }
      }
    }

    // Handle different webhook events
    switch (event) {
      case 'PAYMENT_CREATED':
        console.log('New payment created:', payment?.id);
        break;

      case 'PAYMENT_CONFIRMED':
      case 'PAYMENT_RECEIVED':
        console.log('Payment confirmed/received:', payment?.id, 'Value:', payment?.value);
        break;

      case 'PAYMENT_OVERDUE':
        console.log('Payment overdue:', payment?.id);
        break;

      case 'PAYMENT_DELETED':
      case 'PAYMENT_REFUNDED':
        console.log('Payment deleted/refunded:', payment?.id);
        break;

      case 'PAYMENT_CHARGEBACK_REQUESTED':
      case 'PAYMENT_CHARGEBACK_DISPUTE':
        console.log('Chargeback event:', event, payment?.id);
        break;

      default:
        console.log('Unhandled event type:', event);
    }

    return new Response(
      JSON.stringify({ success: true, event }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );

  } catch (error) {
    console.error('Error processing Asaas webhook:', error);
    return new Response(
      JSON.stringify({ error: 'Internal server error' }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
