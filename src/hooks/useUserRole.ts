import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { User } from '@supabase/supabase-js';

export type AppRole = 'super_admin' | 'admin' | 'manager' | 'user';

interface UseUserRoleReturn {
  user: User | null;
  roles: AppRole[];
  isLoading: boolean;
  isSuperAdmin: boolean;
  hasRole: (role: AppRole) => boolean;
}

export function useUserRole(): UseUserRoleReturn {
  const [user, setUser] = useState<User | null>(null);
  const [roles, setRoles] = useState<AppRole[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      (event, session) => {
        setUser(session?.user ?? null);
        
        if (session?.user) {
          setTimeout(() => {
            fetchUserRoles(session.user.id);
          }, 0);
        } else {
          setRoles([]);
          setIsLoading(false);
        }
      }
    );

    supabase.auth.getSession().then(({ data: { session } }) => {
      setUser(session?.user ?? null);
      if (session?.user) {
        fetchUserRoles(session.user.id);
      } else {
        setIsLoading(false);
      }
    });

    return () => subscription.unsubscribe();
  }, []);

  const fetchUserRoles = async (userId: string) => {
    try {
      const { data, error } = await supabase
        .from('user_roles')
        .select('role')
        .eq('user_id', userId);

      if (error) {
        console.error('Error fetching user roles:', error);
        setRoles([]);
      } else {
        setRoles((data || []).map(r => r.role as AppRole));
      }
    } catch (err) {
      console.error('Error fetching user roles:', err);
      setRoles([]);
    } finally {
      setIsLoading(false);
    }
  };

  const hasRole = (role: AppRole): boolean => roles.includes(role);
  const isSuperAdmin = hasRole('super_admin');

  return {
    user,
    roles,
    isLoading,
    isSuperAdmin,
    hasRole,
  };
}
