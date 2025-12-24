import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

interface CreateUserRequest {
  email: string;
  password: string;
  full_name?: string;
  phone?: string;
  role?: 'super_admin' | 'admin' | 'manager' | 'user';
  tenant_id?: string;
  module_ids?: string[];
}

Deno.serve(async (req) => {
  // Handle CORS preflight requests
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    // Create Supabase client with service role for admin operations
    const supabaseAdmin = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '',
      { auth: { autoRefreshToken: false, persistSession: false } }
    );

    // Verify the caller is a super_admin
    const authHeader = req.headers.get('Authorization');
    if (!authHeader) {
      return new Response(
        JSON.stringify({ error: 'Missing authorization header' }),
        { status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const token = authHeader.replace('Bearer ', '');
    const { data: { user: callerUser }, error: authError } = await supabaseAdmin.auth.getUser(token);
    
    if (authError || !callerUser) {
      return new Response(
        JSON.stringify({ error: 'Invalid token' }),
        { status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Check if caller has super_admin role
    const { data: callerRoles, error: rolesError } = await supabaseAdmin
      .from('user_roles')
      .select('role')
      .eq('user_id', callerUser.id)
      .eq('role', 'super_admin')
      .single();

    if (rolesError || !callerRoles) {
      return new Response(
        JSON.stringify({ error: 'Unauthorized - Super admin access required' }),
        { status: 403, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Parse request body
    const body: CreateUserRequest = await req.json();
    
    if (!body.email || !body.password) {
      return new Response(
        JSON.stringify({ error: 'Email and password are required' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    console.log('Creating user:', body.email);

    // Create the user using admin API
    const { data: newUser, error: createError } = await supabaseAdmin.auth.admin.createUser({
      email: body.email,
      password: body.password,
      email_confirm: true,
      user_metadata: {
        full_name: body.full_name,
      }
    });

    if (createError) {
      console.error('Error creating user:', createError);
      return new Response(
        JSON.stringify({ error: createError.message }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const userId = newUser.user.id;
    console.log('User created with ID:', userId);

    // Update profile with additional info
    if (body.full_name || body.phone) {
      const { error: profileError } = await supabaseAdmin
        .from('profiles')
        .update({
          full_name: body.full_name,
          phone: body.phone,
        })
        .eq('id', userId);

      if (profileError) {
        console.error('Error updating profile:', profileError);
      }
    }

    // Assign role if specified (and not 'user' which is default)
    if (body.role && body.role !== 'user') {
      const { error: roleError } = await supabaseAdmin
        .from('user_roles')
        .insert({
          user_id: userId,
          role: body.role,
        });

      if (roleError) {
        console.error('Error assigning role:', roleError);
      }
    }

    // Associate with tenant if specified
    if (body.tenant_id) {
      const { error: tenantError } = await supabaseAdmin
        .from('tenant_users')
        .insert({
          user_id: userId,
          tenant_id: body.tenant_id,
          role: body.role === 'admin' ? 'admin' : 'user',
        });

      if (tenantError) {
        console.error('Error associating tenant:', tenantError);
      }
    }

    // Assign modules if specified
    if (body.module_ids && body.module_ids.length > 0) {
      const moduleInserts = body.module_ids.map(moduleId => ({
        user_id: userId,
        module_id: moduleId,
      }));

      const { error: modulesError } = await supabaseAdmin
        .from('user_modules')
        .insert(moduleInserts);

      if (modulesError) {
        console.error('Error assigning modules:', modulesError);
      }
    }

    console.log('User setup completed successfully');

    return new Response(
      JSON.stringify({ 
        success: true, 
        user: {
          id: userId,
          email: newUser.user.email,
        }
      }),
      { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );

  } catch (error) {
    console.error('Unexpected error:', error);
    return new Response(
      JSON.stringify({ error: 'Internal server error' }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
