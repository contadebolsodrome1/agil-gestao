import { useState, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Logo } from "@/components/Logo";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { LoginForm, SignUpForm, ForgotPasswordForm } from "@/components/auth";
import { useAuthContext } from "@/providers/AuthProvider";
import { supabase } from "@/integrations/supabase/client";

type AuthMode = 'login' | 'signup' | 'forgot-password';

const Auth = () => {
  const [mode, setMode] = useState<AuthMode>('login');
  const navigate = useNavigate();
  const { user, loading, isSuperAdmin } = useAuthContext();

  useEffect(() => {
    if (!loading && user) {
      // Redirect based on role
      if (isSuperAdmin) {
        navigate('/super-admin');
      } else {
        navigate('/dashboard');
      }
    }
  }, [user, loading, isSuperAdmin, navigate]);

  const getTitle = () => {
    switch (mode) {
      case 'login':
        return 'Bem-vindo de volta';
      case 'signup':
        return 'Criar conta';
      case 'forgot-password':
        return 'Recuperar senha';
    }
  };

  const getDescription = () => {
    switch (mode) {
      case 'login':
        return 'Entre com suas credenciais para acessar';
      case 'signup':
        return 'Preencha os dados para criar sua conta';
      case 'forgot-password':
        return 'Digite seu e-mail para recuperar sua senha';
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="h-8 w-8 border-4 border-primary/30 border-t-primary rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background flex">
      {/* Left side - Form */}
      <div className="flex-1 flex items-center justify-center p-6 md:p-12">
        <div className="w-full max-w-md">
          <div className="mb-8">
            <Link to="/">
              <Logo size="lg" />
            </Link>
          </div>

          <Card variant="gradient" className="border-0 shadow-xl">
            <CardHeader className="space-y-1 pb-6">
              <CardTitle className="text-2xl font-bold">
                {getTitle()}
              </CardTitle>
              <CardDescription>
                {getDescription()}
              </CardDescription>
            </CardHeader>
            <CardContent>
              {mode === 'login' && (
                <LoginForm 
                  onForgotPassword={() => setMode('forgot-password')}
                />
              )}
              
              {mode === 'signup' && (
                <SignUpForm />
              )}
              
              {mode === 'forgot-password' && (
                <ForgotPasswordForm 
                  onBack={() => setMode('login')}
                  onSuccess={() => setMode('login')}
                />
              )}

              {mode !== 'forgot-password' && (
                <div className="mt-6">
                  <Separator className="my-4" />
                  <p className="text-center text-sm text-muted-foreground">
                    {mode === 'login' ? "Não tem uma conta?" : "Já tem uma conta?"}{" "}
                    <button
                      type="button"
                      className="text-primary font-medium hover:underline"
                      onClick={() => setMode(mode === 'login' ? 'signup' : 'login')}
                    >
                      {mode === 'login' ? "Criar conta" : "Fazer login"}
                    </button>
                  </p>
                </div>
              )}
            </CardContent>
          </Card>

          <p className="text-center text-xs text-muted-foreground mt-6">
            Ao continuar, você concorda com nossos{" "}
            <a href="#" className="underline hover:text-foreground">
              Termos de Uso
            </a>{" "}
            e{" "}
            <a href="#" className="underline hover:text-foreground">
              Política de Privacidade
            </a>
          </p>
        </div>
      </div>

      {/* Right side - Image/Pattern */}
      <div className="hidden lg:flex flex-1 bg-gradient-sidebar relative overflow-hidden">
        <div className="absolute inset-0 bg-[linear-gradient(to_right,rgba(255,255,255,0.03)_1px,transparent_1px),linear-gradient(to_bottom,rgba(255,255,255,0.03)_1px,transparent_1px)] bg-[size:4rem_4rem]" />
        <div className="absolute top-1/4 left-1/4 w-64 h-64 bg-accent/20 rounded-full blur-3xl animate-float" />
        <div className="absolute bottom-1/4 right-1/4 w-80 h-80 bg-primary/20 rounded-full blur-3xl animate-float stagger-2" />
        
        <div className="relative z-10 flex items-center justify-center w-full p-12">
          <div className="text-center text-sidebar-foreground">
            <h2 className="text-3xl md:text-4xl font-bold mb-4">
              Simplifique sua gestão
            </h2>
            <p className="text-lg text-sidebar-foreground/70 max-w-md">
              Junte-se a milhares de empresas que já transformaram seus negócios com o IMPULSO
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Auth;
