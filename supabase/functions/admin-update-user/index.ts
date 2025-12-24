import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

interface UpdateUserRequest {
  user_id: string;
  action: 'update' | 'ban' | 'unban' | 'reset_password' | 'update_role' | 'update_modules';
  // For update action
  full_name?: string;
  phone?: string;
  // For role update
  role?: 'super_admin' | 'admin' | 'manager' | 'user';
  // For modules update
  module_ids?: string[];
  // For tenant association
  tenant_id?: string;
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
    const body: UpdateUserRequest = await req.json();
    
    if (!body.user_id || !body.action) {
      return new Response(
        JSON.stringify({ error: 'user_id and action are required' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    console.log('Processing action:', body.action, 'for user:', body.user_id);

    switch (body.action) {
      case 'update': {
        const updateData: Record<string, unknown> = {};
        if (body.full_name !== undefined) updateData.full_name = body.full_name;
        if (body.phone !== undefined) updateData.phone = body.phone;

        if (Object.keys(updateData).length > 0) {
          const { error: updateError } = await supabaseAdmin
            .from('profiles')
            .update(updateData)
            .eq('id', body.user_id);

          if (updateError) {
            throw new Error(`Failed to update profile: ${updateError.message}`);
          }
        }
        break;
      }

      case 'ban': {
        const { error: banError } = await supabaseAdmin.auth.admin.updateUserById(
          body.user_id,
          { ban_duration: '876000h' } // ~100 years
        );
        if (banError) {
          throw new Error(`Failed to ban user: ${banError.message}`);
        }
        break;
      }

      case 'unban': {
        const { error: unbanError } = await supabaseAdmin.auth.admin.updateUserById(
          body.user_id,
          { ban_duration: 'none' }
        );
        if (unbanError) {
          throw new Error(`Failed to unban user: ${unbanError.message}`);
        }
        break;
      }

      case 'reset_password': {
        // Get user email first
        const { data: userData, error: userError } = await supabaseAdmin.auth.admin.getUserById(body.user_id);
        if (userError || !userData.user?.email) {
          throw new Error('Failed to get user email');
        }

        const { error: resetError } = await supabaseAdmin.auth.resetPasswordForEmail(
          userData.user.email,
          { redirectTo: `${Deno.env.get('SUPABASE_URL')?.replace('.supabase.co', '.lovableproject.com')}/auth` }
        );
        if (resetError) {
          throw new Error(`Failed to send reset email: ${resetError.message}`);
        }
        break;
      }

      case 'update_role': {
        if (!body.role) {
          throw new Error('Role is required for update_role action');
        }

        // Remove existing roles
        await supabaseAdmin
          .from('user_roles')
          .delete()
          .eq('user_id', body.user_id);

        // Add new role if not 'user' (user is default, no entry needed)
        if (body.role !== 'user') {
          const { error: roleError } = await supabaseAdmin
            .from('user_roles')
            .insert({
              user_id: body.user_id,
              role: body.role,
            });

          if (roleError) {
            throw new Error(`Failed to assign role: ${roleError.message}`);
          }
        }
        break;
      }

      case 'update_modules': {
        // Remove all existing module associations
        await supabaseAdmin
          .from('user_modules')
          .delete()
          .eq('user_id', body.user_id);

        // Add new module associations
        if (body.module_ids && body.module_ids.length > 0) {
          const moduleInserts = body.module_ids.map(moduleId => ({
            user_id: body.user_id,
            module_id: moduleId,
          }));

          const { error: modulesError } = await supabaseAdmin
            .from('user_modules')
            .insert(moduleInserts);

          if (modulesError) {
            throw new Error(`Failed to assign modules: ${modulesError.message}`);
          }
        }
        break;
      }

      default:
        return new Response(
          JSON.stringify({ error: 'Invalid action' }),
          { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
    }

    console.log('Action completed successfully');

    return new Response(
      JSON.stringify({ success: true }),
      { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );

  } catch (error) {
    console.error('Error:', error);
    const errorMessage = error instanceof Error ? error.message : 'Internal server error';
    return new Response(
      JSON.stringify({ error: errorMessage }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
