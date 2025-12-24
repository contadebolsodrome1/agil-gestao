import { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import { 
  Wallet, 
  ExternalLink, 
  Eye, 
  EyeOff, 
  Loader2, 
  CheckCircle, 
  XCircle,
  ArrowRight,
  Building2
} from 'lucide-react';

interface AsaasSetupProps {
  tenantId: string;
  onConfigured: () => void;
}

export function AsaasSetup({ tenantId, onConfigured }: AsaasSetupProps) {
  const [apiKey, setApiKey] = useState('');
  const [environment, setEnvironment] = useState<'sandbox' | 'production'>('sandbox');
  const [showApiKey, setShowApiKey] = useState(false);
  const [isTesting, setIsTesting] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [connectionStatus, setConnectionStatus] = useState<'idle' | 'connected' | 'error'>('idle');
  const [accountInfo, setAccountInfo] = useState<any>(null);
  const [referralLink, setReferralLink] = useState<string | null>(null);
  const [loadingReferral, setLoadingReferral] = useState(true);

  useEffect(() => {
    fetchReferralLink();
  }, []);

  const fetchReferralLink = async () => {
    try {
      const { data, error } = await supabase
        .from('integrations')
        .select('config')
        .eq('name', 'asaas')
        .single();

      if (error) {
        console.error('Error fetching referral link:', error);
      } else if (data?.config) {
        const config = data.config as Record<string, any>;
        setReferralLink(config.referral_link || null);
      }
    } catch (err) {
      console.error('Error:', err);
    } finally {
      setLoadingReferral(false);
    }
  };

  const testConnection = async () => {
    if (!apiKey) {
      toast.error('Informe sua API Key');
      return;
    }

    setIsTesting(true);
    setConnectionStatus('idle');

    try {
      const { data, error } = await supabase.functions.invoke('asaas-test-connection', {
        body: {
          api_key: apiKey,
          environment
        }
      });

      if (error) throw error;

      if (data.success) {
        setConnectionStatus('connected');
        setAccountInfo(data.account);
        toast.success(`Conectado: ${data.account.name || data.account.tradingName}`);
      } else {
        setConnectionStatus('error');
        toast.error(data.error || 'Falha na conexão');
      }
    } catch (err: any) {
      console.error('Error testing connection:', err);
      setConnectionStatus('error');
      toast.error('Erro ao testar conexão');
    } finally {
      setIsTesting(false);
    }
  };

  const saveConfiguration = async () => {
    if (!apiKey) {
      toast.error('Informe sua API Key');
      return;
    }

    if (connectionStatus !== 'connected') {
      toast.error('Teste a conexão primeiro');
      return;
    }

    setIsSaving(true);

    try {
      const { data, error } = await supabase.functions.invoke('tenant-save-asaas-config', {
        body: {
          tenant_id: tenantId,
          api_key: apiKey,
          environment,
          wallet_id: accountInfo?.walletId || null
        }
      });

      if (error) throw error;

      if (data.success) {
        toast.success('Configuração salva com sucesso!');
        onConfigured();
      } else {
        toast.error(data.error || 'Erro ao salvar configuração');
      }
    } catch (err: any) {
      console.error('Error saving config:', err);
      toast.error('Erro ao salvar configuração');
    } finally {
      setIsSaving(false);
    }
  };

  const openReferralLink = () => {
    if (referralLink) {
      window.open(referralLink, '_blank');
    }
  };

  return (
    <div className="flex items-center justify-center min-h-[60vh]">
      <Card className="w-full max-w-lg">
        <CardHeader className="text-center">
          <div className="mx-auto mb-4 p-3 rounded-full bg-primary/10 w-fit">
            <Wallet className="h-8 w-8 text-primary" />
          </div>
          <CardTitle className="text-2xl">Configure o Asaas</CardTitle>
          <CardDescription className="text-base">
            Para usar o módulo financeiro, você precisa conectar sua conta Asaas
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          {/* Step 1: Create Account */}
          {referralLink && (
            <>
              <div className="space-y-3">
                <div className="flex items-center gap-2">
                  <Badge variant="outline" className="rounded-full">1</Badge>
                  <Label className="text-sm font-medium">Criar conta no Asaas</Label>
                </div>
                <p className="text-sm text-muted-foreground pl-8">
                  Se você ainda não tem uma conta, crie agora pelo nosso link parceiro
                </p>
                <Button 
                  variant="outline" 
                  className="w-full"
                  onClick={openReferralLink}
                  disabled={loadingReferral}
                >
                  {loadingReferral ? (
                    <Loader2 className="h-4 w-4 animate-spin mr-2" />
                  ) : (
                    <Building2 className="h-4 w-4 mr-2" />
                  )}
                  Criar minha conta no Asaas
                  <ExternalLink className="h-4 w-4 ml-2" />
                </Button>
              </div>
              <Separator />
            </>
          )}

          {/* Step 2: API Key */}
          <div className="space-y-3">
            <div className="flex items-center gap-2">
              <Badge variant="outline" className="rounded-full">{referralLink ? '2' : '1'}</Badge>
              <Label className="text-sm font-medium">Conectar sua conta</Label>
            </div>
            <p className="text-sm text-muted-foreground pl-8">
              Insira sua API Key do Asaas para conectar sua conta
            </p>
            <div className="space-y-4 pl-8">
              <div className="space-y-2">
                <Label>API Key</Label>
                <div className="relative">
                  <Input
                    type={showApiKey ? 'text' : 'password'}
                    value={apiKey}
                    onChange={(e) => setApiKey(e.target.value)}
                    placeholder="$aact_..."
                    className="pr-10"
                  />
                  <button
                    type="button"
                    onClick={() => setShowApiKey(!showApiKey)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                  >
                    {showApiKey ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
                <p className="text-xs text-muted-foreground">
                  Encontre sua API Key em: Asaas → Configurações → Integrações → API
                </p>
              </div>

              <div className="space-y-2">
                <Label>Ambiente</Label>
                <Select value={environment} onValueChange={(v) => setEnvironment(v as 'sandbox' | 'production')}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="sandbox">Sandbox (Testes)</SelectItem>
                    <SelectItem value="production">Produção</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              {accountInfo && connectionStatus === 'connected' && (
                <div className="p-3 bg-green-500/10 border border-green-500/20 rounded-lg">
                  <div className="flex items-center gap-2">
                    <CheckCircle className="h-4 w-4 text-green-500" />
                    <span className="text-sm font-medium text-green-700 dark:text-green-300">
                      Conta conectada
                    </span>
                  </div>
                  <p className="text-sm mt-1">{accountInfo.name || accountInfo.tradingName}</p>
                  <p className="text-xs text-muted-foreground">{accountInfo.email}</p>
                </div>
              )}

              {connectionStatus === 'error' && (
                <div className="p-3 bg-destructive/10 border border-destructive/20 rounded-lg">
                  <div className="flex items-center gap-2">
                    <XCircle className="h-4 w-4 text-destructive" />
                    <span className="text-sm font-medium text-destructive">
                      Falha na conexão
                    </span>
                  </div>
                  <p className="text-xs text-muted-foreground mt-1">
                    Verifique sua API Key e tente novamente
                  </p>
                </div>
              )}
            </div>
          </div>

          {/* Actions */}
          <div className="flex gap-2 pt-4">
            <Button
              variant="outline"
              className="flex-1"
              onClick={testConnection}
              disabled={isTesting || !apiKey}
            >
              {isTesting ? (
                <Loader2 className="h-4 w-4 animate-spin mr-2" />
              ) : connectionStatus === 'connected' ? (
                <CheckCircle className="h-4 w-4 mr-2 text-green-500" />
              ) : connectionStatus === 'error' ? (
                <XCircle className="h-4 w-4 mr-2 text-destructive" />
              ) : null}
              Testar Conexão
            </Button>
            <Button
              className="flex-1"
              onClick={saveConfiguration}
              disabled={isSaving || connectionStatus !== 'connected'}
            >
              {isSaving ? (
                <Loader2 className="h-4 w-4 animate-spin mr-2" />
              ) : (
                <ArrowRight className="h-4 w-4 mr-2" />
              )}
              Salvar e Continuar
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
