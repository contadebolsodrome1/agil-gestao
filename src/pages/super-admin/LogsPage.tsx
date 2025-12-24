import { useState } from 'react';
import { ScrollText, Search, Filter, Calendar, User, Activity } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';

const logs = [
  { id: '1', user: 'admin@impulso.app', action: 'LOGIN', entity: 'auth', details: 'Login bem sucedido', ip: '187.45.123.45', timestamp: '2024-01-15 14:32:15' },
  { id: '2', user: 'joao@saborarte.com', action: 'CREATE', entity: 'sales', details: 'Nova venda #1234 criada', ip: '189.34.56.78', timestamp: '2024-01-15 14:28:42' },
  { id: '3', user: 'admin@impulso.app', action: 'UPDATE', entity: 'tenants', details: 'Plano atualizado para Pro', ip: '187.45.123.45', timestamp: '2024-01-15 14:15:30' },
  { id: '4', user: 'maria@fashionstyle.com', action: 'DELETE', entity: 'products', details: 'Produto SKU-456 removido', ip: '200.123.45.67', timestamp: '2024-01-15 13:55:18' },
  { id: '5', user: 'admin@impulso.app', action: 'CREATE', entity: 'user_roles', details: 'Role admin atribuída', ip: '187.45.123.45', timestamp: '2024-01-15 13:42:05' },
  { id: '6', user: 'carlos@barbearia.com', action: 'UPDATE', entity: 'inventory', details: 'Estoque atualizado', ip: '177.88.99.11', timestamp: '2024-01-15 13:30:22' },
  { id: '7', user: 'system', action: 'BACKUP', entity: 'database', details: 'Backup automático realizado', ip: 'internal', timestamp: '2024-01-15 12:00:00' },
  { id: '8', user: 'ana@mercado.com', action: 'LOGIN_FAILED', entity: 'auth', details: 'Tentativa de login falhou', ip: '201.22.33.44', timestamp: '2024-01-15 11:45:33' },
];

export default function LogsPage() {
  const [search, setSearch] = useState('');

  const getActionBadge = (action: string) => {
    switch (action) {
      case 'CREATE':
        return <Badge variant="success">CREATE</Badge>;
      case 'UPDATE':
        return <Badge variant="warning">UPDATE</Badge>;
      case 'DELETE':
        return <Badge variant="destructive">DELETE</Badge>;
      case 'LOGIN':
        return <Badge variant="accent">LOGIN</Badge>;
      case 'LOGIN_FAILED':
        return <Badge variant="destructive">LOGIN_FAILED</Badge>;
      case 'BACKUP':
        return <Badge variant="muted">BACKUP</Badge>;
      default:
        return <Badge variant="muted">{action}</Badge>;
    }
  };

  const filteredLogs = logs.filter(
    (log) =>
      log.user.toLowerCase().includes(search.toLowerCase()) ||
      log.action.toLowerCase().includes(search.toLowerCase()) ||
      log.entity.toLowerCase().includes(search.toLowerCase()) ||
      log.details.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold">Logs de Auditoria</h1>
        <p className="text-muted-foreground">Histórico de ações na plataforma</p>
      </div>

      {/* Stats */}
      <div className="grid gap-4 md:grid-cols-4">
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-3">
              <Activity className="h-8 w-8 text-primary opacity-50" />
              <div>
                <div className="text-2xl font-bold">12,847</div>
                <p className="text-sm text-muted-foreground">Total de Logs</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-3">
              <User className="h-8 w-8 text-green-500 opacity-50" />
              <div>
                <div className="text-2xl font-bold">847</div>
                <p className="text-sm text-muted-foreground">Logins Hoje</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-3">
              <ScrollText className="h-8 w-8 text-yellow-500 opacity-50" />
              <div>
                <div className="text-2xl font-bold">2,156</div>
                <p className="text-sm text-muted-foreground">Ações Hoje</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-3">
              <Calendar className="h-8 w-8 text-destructive opacity-50" />
              <div>
                <div className="text-2xl font-bold">23</div>
                <p className="text-sm text-muted-foreground">Falhas de Login</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Logs Table */}
      <Card>
        <CardHeader>
          <div className="flex items-center gap-4">
            <div className="relative flex-1 max-w-sm">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Buscar logs..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="pl-10"
              />
            </div>
            <Button variant="outline">
              <Filter className="h-4 w-4 mr-2" />
              Filtros
            </Button>
            <Button variant="outline">
              <Calendar className="h-4 w-4 mr-2" />
              Período
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Data/Hora</TableHead>
                <TableHead>Usuário</TableHead>
                <TableHead>Ação</TableHead>
                <TableHead>Entidade</TableHead>
                <TableHead>Detalhes</TableHead>
                <TableHead>IP</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredLogs.map((log) => (
                <TableRow key={log.id}>
                  <TableCell className="text-muted-foreground font-mono text-sm">
                    {log.timestamp}
                  </TableCell>
                  <TableCell className="font-medium">{log.user}</TableCell>
                  <TableCell>{getActionBadge(log.action)}</TableCell>
                  <TableCell>
                    <Badge variant="muted">{log.entity}</Badge>
                  </TableCell>
                  <TableCell className="max-w-xs truncate">{log.details}</TableCell>
                  <TableCell className="text-muted-foreground font-mono text-sm">
                    {log.ip}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}
