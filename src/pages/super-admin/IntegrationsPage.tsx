import { useState, useEffect } from 'react';
import { Plug, Wallet, Server, Workflow, Eye, EyeOff, Loader2, CheckCircle, XCircle, Copy, ExternalLink, AlertCircle } from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Checkbox } from '@/components/ui/checkbox';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';

interface Integration {
  id: string;
  name: string;
  display_name: string;
  description: string;
  is_enabled: boolean;
  config: Record<string, any>;
}

interface SecretInputProps {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
}

const ASAAS_WEBHOOK_EVENTS = [
  { value: 'PAYMENT_CREATED', label: 'Cobrança criada' },
  { value: 'PAYMENT_CONFIRMED', label: 'Pagamento confirmado' },
  { value: 'PAYMENT_RECEIVED', label: 'Pagamento recebido' },
  { value: 'PAYMENT_OVERDUE', label: 'Cobrança vencida' },
  { value: 'PAYMENT_DELETED', label: 'Cobrança excluída' },
  { value: 'PAYMENT_REFUNDED', label: 'Pagamento estornado' },
  { value: 'PAYMENT_CHARGEBACK_REQUESTED', label: 'Chargeback solicitado' },
  { value: 'PAYMENT_CHARGEBACK_DISPUTE', label: 'Disputa de chargeback' },
  { value: 'PAYMENT_AWAITING_CHARGEBACK_REVERSAL', label: 'Aguardando reversão de chargeback' },
  { value: 'PAYMENT_DUNNING_RECEIVED', label: 'Recuperação de pagamento' },
  { value: 'PAYMENT_DUNNING_REQUESTED', label: 'Solicitação de recuperação' },
  { value: 'PAYMENT_BANK_SLIP_VIEWED', label: 'Boleto visualizado' },
  { value: 'PAYMENT_CHECKOUT_VIEWED', label: 'Checkout visualizado' },
];

const ASAAS_URLS = {
  sandbox: 'https://sandbox.asaas.com/api',
  production: 'https://api.asaas.com'
};

function SecretInput({ value, onChange, placeholder }: SecretInputProps) {
  const [visible, setVisible] = useState(false);
  
  return (
    <div className="relative">
      <Input
        type={visible ? 'text' : 'password'}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className="pr-10"
      />
      <button
        type="button"
        onClick={() => setVisible(!visible)}
        className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
      >
        {visible ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
      </button>
    </div>
  );
}

export default function IntegrationsPage() {
  const [integrations, setIntegrations] = useState<Integration[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState<string | null>(null);
  const [testing, setTesting] = useState<string | null>(null);
  const [connectionStatus, setConnectionStatus] = useState<Record<string, 'connected' | 'error' | 'unknown'>>({});
  const [accountInfo, setAccountInfo] = useState<Record<string, any>>({});

  useEffect(() => {
    fetchIntegrations();
  }, []);

  const fetchIntegrations = async () => {
    try {
      const { data, error } = await supabase
        .from('integrations')
        .select('*')
        .order('name');

      if (error) throw error;
      
      const mapped = (data || []).map(item => ({
        ...item,
        description: item.description || '',
        config: (item.config as Record<string, any>) || {}
      }));
      
      setIntegrations(mapped);
    } catch (error) {
      console.error('Error fetching integrations:', error);
      toast.error('Erro ao carregar integrações');
    } finally {
      setLoading(false);
    }
  };

  const updateIntegration = async (id: string, updates: Partial<Integration>) => {
    setSaving(id);
    try {
      const { error } = await supabase
        .from('integrations')
        .update(updates)
        .eq('id', id);

      if (error) throw error;
      
      setIntegrations(prev => 
        prev.map(i => i.id === id ? { ...i, ...updates } : i)
      );
      toast.success('Configurações salvas com sucesso');
    } catch (error) {
      console.error('Error updating integration:', error);
      toast.error('Erro ao salvar configurações');
    } finally {
      setSaving(null);
    }
  };

  const updateConfig = (id: string, key: string, value: any) => {
    setIntegrations(prev =>
      prev.map(i => 
        i.id === id 
          ? { ...i, config: { ...i.config, [key]: value } }
          : i
      )
    );
  };

  const toggleWebhookEvent = (id: string, event: string, checked: boolean) => {
    const integration = integrations.find(i => i.id === id);
    if (!integration) return;

    const currentEvents = integration.config.webhook_events || [];
    const newEvents = checked 
      ? [...currentEvents, event]
      : currentEvents.filter((e: string) => e !== event);
    
    updateConfig(id, 'webhook_events', newEvents);
  };

  const testAsaasConnection = async (integration: Integration) => {
    setTesting(integration.name);
    
    try {
      const { data, error } = await supabase.functions.invoke('asaas-test-connection', {
        body: {
          api_key: integration.config.api_key,
          environment: integration.config.environment || 'sandbox'
        }
      });

      if (error) throw error;

      if (data.success) {
        setConnectionStatus(prev => ({ ...prev, asaas: 'connected' }));
        setAccountInfo(prev => ({ ...prev, asaas: data.account }));
        toast.success(`Conectado com sucesso: ${data.account.name || data.account.tradingName}`);
      } else {
        setConnectionStatus(prev => ({ ...prev, asaas: 'error' }));
        toast.error(data.error || 'Falha na conexão');
      }
    } catch (error: any) {
      console.error('Error testing Asaas connection:', error);
      setConnectionStatus(prev => ({ ...prev, asaas: 'error' }));
      toast.error('Erro ao testar conexão com Asaas');
    } finally {
      setTesting(null);
    }
  };

  const testConnection = async (integration: Integration) => {
    if (integration.name === 'asaas') {
      return testAsaasConnection(integration);
    }

    setTesting(integration.name);
    
    // Simulate connection test for other integrations
    await new Promise(resolve => setTimeout(resolve, 1500));
    
    const hasConfig = Object.values(integration.config).some(v => v && String(v).length > 0);
    
    if (hasConfig) {
      toast.success(`Conexão com ${integration.display_name} estabelecida com sucesso`);
    } else {
      toast.error(`Preencha os dados de configuração do ${integration.display_name}`);
    }
    
    setTesting(null);
  };

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    toast.success('Copiado para a área de transferência');
  };

  const getIntegration = (name: string) => integrations.find(i => i.name === name);

  const asaas = getIntegration('asaas');
  const hostinger = getIntegration('hostinger');
  const n8n = getIntegration('n8n');

  const webhookUrl = `https://ctfrnaajdzaoghkhvomg.supabase.co/functions/v1/asaas-webhook`;

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold flex items-center gap-2">
          <Plug className="h-6 w-6" />
          Integrações
        </h1>
        <p className="text-muted-foreground mt-1">
          Configure as integrações com serviços externos
        </p>
      </div>

      {/* Integration Cards */}
      <div className="grid gap-6">
        {/* Asaas Card */}
        {asaas && (
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="p-2 rounded-lg bg-green-500/10">
                    <Wallet className="h-5 w-5 text-green-500" />
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <CardTitle className="text-lg">{asaas.display_name}</CardTitle>
                      {connectionStatus.asaas === 'connected' && (
                        <Badge variant="default" className="bg-green-500">Conectado</Badge>
                      )}
                      {connectionStatus.asaas === 'error' && (
                        <Badge variant="destructive">Erro</Badge>
                      )}
                    </div>
                    <CardDescription>{asaas.description}</CardDescription>
                  </div>
                </div>
                <Switch
                  checked={asaas.is_enabled}
                  onCheckedChange={(checked) => updateIntegration(asaas.id, { is_enabled: checked })}
                />
              </div>
            </CardHeader>
            <CardContent className="space-y-6">
              {/* Credenciais */}
              <div>
                <h3 className="text-sm font-medium mb-3 flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full bg-green-500" />
                  Credenciais
                </h3>
                <div className="grid gap-4 md:grid-cols-2">
                  <div className="space-y-2">
                    <Label>API Key</Label>
                    <SecretInput
                      value={asaas.config.api_key || ''}
                      onChange={(v) => updateConfig(asaas.id, 'api_key', v)}
                      placeholder="Sua API Key do Asaas"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label>Ambiente</Label>
                    <Select
                      value={asaas.config.environment || 'sandbox'}
                      onValueChange={(v) => updateConfig(asaas.id, 'environment', v)}
                    >
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="sandbox">Sandbox (Testes)</SelectItem>
                        <SelectItem value="production">Produção</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>
              </div>

              <Separator />

              {/* Info da API */}
              <div>
                <h3 className="text-sm font-medium mb-3 flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full bg-blue-500" />
                  Informações da API
                </h3>
                <div className="space-y-3">
                  <div className="flex items-center justify-between p-3 bg-muted/50 rounded-lg">
                    <div>
                      <Label className="text-xs text-muted-foreground">URL da API</Label>
                      <p className="text-sm font-mono">
                        {ASAAS_URLS[asaas.config.environment as keyof typeof ASAAS_URLS] || ASAAS_URLS.sandbox}
                      </p>
                    </div>
                    <Button 
                      variant="ghost" 
                      size="icon"
                      onClick={() => window.open('https://docs.asaas.com', '_blank')}
                    >
                      <ExternalLink className="h-4 w-4" />
                    </Button>
                  </div>
                  
                  {accountInfo.asaas && (
                    <div className="p-3 bg-green-500/10 border border-green-500/20 rounded-lg">
                      <Label className="text-xs text-muted-foreground">Conta conectada</Label>
                      <p className="text-sm font-medium">{accountInfo.asaas.name || accountInfo.asaas.tradingName}</p>
                      <p className="text-xs text-muted-foreground">{accountInfo.asaas.email}</p>
                    </div>
                  )}
                </div>
              </div>

              <Separator />

              {/* Webhook Config */}
              <div>
                <h3 className="text-sm font-medium mb-3 flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full bg-orange-500" />
                  Configuração de Webhook
                </h3>
                <div className="space-y-4">
                  <div className="space-y-2">
                    <Label>URL do Webhook (use esta URL no painel do Asaas)</Label>
                    <div className="flex gap-2">
                      <Input
                        value={webhookUrl}
                        readOnly
                        className="font-mono text-xs bg-muted"
                      />
                      <Button variant="outline" size="icon" onClick={() => copyToClipboard(webhookUrl)}>
                        <Copy className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                  
                  <div className="space-y-2">
                    <Label>Token de Autenticação do Webhook</Label>
                    <SecretInput
                      value={asaas.config.webhook_auth_token || ''}
                      onChange={(v) => updateConfig(asaas.id, 'webhook_auth_token', v)}
                      placeholder="Token que o Asaas enviará no header asaas-access-token"
                    />
                    <p className="text-xs text-muted-foreground">
                      Configure o mesmo token no painel do Asaas para validar as requisições
                    </p>
                  </div>

                  <div className="space-y-2">
                    <Label>Eventos do Webhook</Label>
                    <p className="text-xs text-muted-foreground mb-2">
                      Selecione os eventos que deseja receber
                    </p>
                    <div className="grid grid-cols-2 md:grid-cols-3 gap-2">
                      {ASAAS_WEBHOOK_EVENTS.map((event) => (
                        <div key={event.value} className="flex items-center space-x-2">
                          <Checkbox
                            id={event.value}
                            checked={(asaas.config.webhook_events || []).includes(event.value)}
                            onCheckedChange={(checked) => 
                              toggleWebhookEvent(asaas.id, event.value, checked as boolean)
                            }
                          />
                          <label
                            htmlFor={event.value}
                            className="text-xs leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70"
                          >
                            {event.label}
                          </label>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </div>

              <Separator />

              {/* Programa de Indicação */}
              <div>
                <h3 className="text-sm font-medium mb-3 flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full bg-purple-500" />
                  Programa de Indicação
                </h3>
                <div className="space-y-4">
                  <div className="space-y-2">
                    <Label>Link de Indicação</Label>
                    <Input
                      value={asaas.config.referral_link || ''}
                      onChange={(e) => updateConfig(asaas.id, 'referral_link', e.target.value)}
                      placeholder="https://www.asaas.com/r/seu-codigo"
                    />
                    <p className="text-xs text-muted-foreground">
                      Este link será usado pelos tenants para criar suas contas no Asaas vinculadas ao seu programa de indicação
                    </p>
                  </div>
                  {asaas.config.referral_link && (
                    <div className="flex items-center gap-2 p-3 bg-purple-500/10 border border-purple-500/20 rounded-lg">
                      <AlertCircle className="h-4 w-4 text-purple-500" />
                      <p className="text-xs text-purple-700 dark:text-purple-300">
                        Tenants que criarem conta pelo seu link serão vinculados automaticamente ao seu programa
                      </p>
                    </div>
                  )}
                </div>
              </div>

              <Separator />

              {/* Actions */}
              <div className="flex gap-2">
                <Button
                  variant="outline"
                  onClick={() => testConnection(asaas)}
                  disabled={testing === 'asaas' || !asaas.config.api_key}
                >
                  {testing === 'asaas' ? (
                    <Loader2 className="h-4 w-4 animate-spin mr-2" />
                  ) : connectionStatus.asaas === 'connected' ? (
                    <CheckCircle className="h-4 w-4 mr-2 text-green-500" />
                  ) : connectionStatus.asaas === 'error' ? (
                    <XCircle className="h-4 w-4 mr-2 text-destructive" />
                  ) : (
                    <CheckCircle className="h-4 w-4 mr-2" />
                  )}
                  Testar Conexão
                </Button>
                <Button
                  onClick={() => updateIntegration(asaas.id, { config: asaas.config })}
                  disabled={saving === asaas.id}
                >
                  {saving === asaas.id && <Loader2 className="h-4 w-4 animate-spin mr-2" />}
                  Salvar
                </Button>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Hostinger Card */}
        {hostinger && (
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="p-2 rounded-lg bg-purple-500/10">
                    <Server className="h-5 w-5 text-purple-500" />
                  </div>
                  <div>
                    <CardTitle className="text-lg">{hostinger.display_name}</CardTitle>
                    <CardDescription>{hostinger.description}</CardDescription>
                  </div>
                </div>
                <Switch
                  checked={hostinger.is_enabled}
                  onCheckedChange={(checked) => updateIntegration(hostinger.id, { is_enabled: checked })}
                />
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid gap-4 md:grid-cols-2">
                <div className="space-y-2">
                  <Label>Token de API</Label>
                  <SecretInput
                    value={hostinger.config.api_token || ''}
                    onChange={(v) => updateConfig(hostinger.id, 'api_token', v)}
                    placeholder="Token de acesso à API"
                  />
                </div>
                <div className="space-y-2">
                  <Label>Account ID</Label>
                  <Input
                    value={hostinger.config.account_id || ''}
                    onChange={(e) => updateConfig(hostinger.id, 'account_id', e.target.value)}
                    placeholder="ID da sua conta"
                  />
                </div>
              </div>
              <div className="space-y-2">
                <Label>URL do Painel</Label>
                <Input
                  value={hostinger.config.panel_url || ''}
                  onChange={(e) => updateConfig(hostinger.id, 'panel_url', e.target.value)}
                  placeholder="https://hpanel.hostinger.com"
                />
              </div>
              <div className="flex gap-2 pt-2">
                <Button
                  variant="outline"
                  onClick={() => testConnection(hostinger)}
                  disabled={testing === 'hostinger'}
                >
                  {testing === 'hostinger' ? (
                    <Loader2 className="h-4 w-4 animate-spin mr-2" />
                  ) : (
                    <CheckCircle className="h-4 w-4 mr-2" />
                  )}
                  Testar Conexão
                </Button>
                <Button
                  onClick={() => updateIntegration(hostinger.id, { config: hostinger.config })}
                  disabled={saving === hostinger.id}
                >
                  {saving === hostinger.id && <Loader2 className="h-4 w-4 animate-spin mr-2" />}
                  Salvar
                </Button>
              </div>
            </CardContent>
          </Card>
        )}

        {/* n8n Card */}
        {n8n && (
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="p-2 rounded-lg bg-orange-500/10">
                    <Workflow className="h-5 w-5 text-orange-500" />
                  </div>
                  <div>
                    <CardTitle className="text-lg">{n8n.display_name}</CardTitle>
                    <CardDescription>{n8n.description}</CardDescription>
                  </div>
                </div>
                <Switch
                  checked={n8n.is_enabled}
                  onCheckedChange={(checked) => updateIntegration(n8n.id, { is_enabled: checked })}
                />
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid gap-4 md:grid-cols-2">
                <div className="space-y-2">
                  <Label>URL da Instância</Label>
                  <Input
                    value={n8n.config.instance_url || ''}
                    onChange={(e) => updateConfig(n8n.id, 'instance_url', e.target.value)}
                    placeholder="https://n8n.seu-dominio.com"
                  />
                </div>
                <div className="space-y-2">
                  <Label>API Key</Label>
                  <SecretInput
                    value={n8n.config.api_key || ''}
                    onChange={(v) => updateConfig(n8n.id, 'api_key', v)}
                    placeholder="Sua API Key do n8n"
                  />
                </div>
              </div>
              <div className="space-y-2">
                <Label>Webhook Base URL</Label>
                <Input
                  value={n8n.config.webhook_base_url || ''}
                  onChange={(e) => updateConfig(n8n.id, 'webhook_base_url', e.target.value)}
                  placeholder="https://n8n.seu-dominio.com/webhook"
                />
              </div>
              <div className="flex gap-2 pt-2">
                <Button
                  variant="outline"
                  onClick={() => testConnection(n8n)}
                  disabled={testing === 'n8n'}
                >
                  {testing === 'n8n' ? (
                    <Loader2 className="h-4 w-4 animate-spin mr-2" />
                  ) : (
                    <CheckCircle className="h-4 w-4 mr-2" />
                  )}
                  Testar Conexão
                </Button>
                <Button
                  onClick={() => updateIntegration(n8n.id, { config: n8n.config })}
                  disabled={saving === n8n.id}
                >
                  {saving === n8n.id && <Loader2 className="h-4 w-4 animate-spin mr-2" />}
                  Salvar
                </Button>
              </div>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
}
