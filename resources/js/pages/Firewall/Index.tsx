import * as React from 'react';
import { Head, router as inertiaRouter } from '@inertiajs/react';
import AppLayout from '@/layouts/app-layout';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { RefreshCw, Trash2 } from 'lucide-react';

interface FirewallRule {
  '.id': string;
  chain?: string;
  action?: string;
  protocol?: string;
  'src-address'?: string;
  'dst-address'?: string;
  'src-port'?: string;
  'dst-port'?: string;
  'in-interface'?: string;
  'out-interface'?: string;
  comment?: string;
  disabled?: string;
  bytes?: string;
  packets?: string;
}

interface Props {
  rules: FirewallRule[];
  router?: any;
  error?: string;
}

function Index({ rules, router: selectedRouter, error }: Props) {
  const handleRefresh = () => {
    inertiaRouter.reload();
  };

  const handleDelete = (rule: FirewallRule) => {
    const ruleDescription = rule.comment || `${rule.chain} - ${rule.action}`;
    if (confirm(`Delete firewall rule: ${ruleDescription}?`)) {
      // Encode the ID to handle special characters like *
      const encodedId = encodeURIComponent(rule['.id']);
      inertiaRouter.delete(`/firewall/${encodedId}`, {
        preserveScroll: true,
        onError: (errors: Record<string, string>) => {
          console.error('Delete error:', errors);
          alert(`Failed to delete firewall rule: ${errors.error || 'Unknown error'}`);
        },
      });
    }
  };

  const handleToggle = (rule: FirewallRule) => {
    // Encode the ID to handle special characters like *
    const encodedId = encodeURIComponent(rule['.id']);
    inertiaRouter.patch(`/firewall/${encodedId}`, {
      disabled: rule.disabled === 'true' ? 'false' : 'true',
    });
  };

  const getActionColor = (action?: string) => {
    switch (action) {
      case 'accept':
        return 'default';
      case 'drop':
      case 'reject':
        return 'destructive';
      default:
        return 'secondary';
    }
  };

  return (
    <>
      <Head title="Firewall Rules" />
      <div className="space-y-6 p-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold">Firewall Rules</h1>
            {selectedRouter && (
              <p className="text-muted-foreground">
                Connected to: {selectedRouter.name}
              </p>
            )}
          </div>
          <div className="flex gap-2">
            <Button variant="outline" onClick={handleRefresh}>
              <RefreshCw className="mr-2 h-4 w-4" />
              Refresh
            </Button>
          </div>
        </div>

        {error && (
          <div className="rounded-lg border border-destructive bg-destructive/10 p-4">
            <p className="text-destructive">{error}</p>
          </div>
        )}

        <Card>
          <CardHeader>
            <CardTitle>Filter Rules</CardTitle>
            <CardDescription>IP firewall filter rules</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Chain</TableHead>
                    <TableHead>Action</TableHead>
                    <TableHead>Protocol</TableHead>
                    <TableHead>Src Address</TableHead>
                    <TableHead>Dst Address</TableHead>
                    <TableHead>Ports</TableHead>
                    <TableHead>Interface</TableHead>
                    <TableHead>Comment</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {rules.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={10} className="text-center text-muted-foreground">
                        No firewall rules found
                      </TableCell>
                    </TableRow>
                  ) : (
                    rules.map((rule) => (
                      <TableRow key={rule['.id']} className={rule.disabled === 'true' ? 'opacity-50' : ''}>
                        <TableCell className="font-medium">{rule.chain || '-'}</TableCell>
                        <TableCell>
                          <Badge variant={getActionColor(rule.action)}>
                            {rule.action || '-'}
                          </Badge>
                        </TableCell>
                        <TableCell className="font-mono text-xs">{rule.protocol || 'any'}</TableCell>
                        <TableCell className="font-mono text-xs">{rule['src-address'] || 'any'}</TableCell>
                        <TableCell className="font-mono text-xs">{rule['dst-address'] || 'any'}</TableCell>
                        <TableCell className="font-mono text-xs">
                          {rule['src-port'] || rule['dst-port'] 
                            ? `${rule['src-port'] || '*'}:${rule['dst-port'] || '*'}`
                            : '-'}
                        </TableCell>
                        <TableCell className="text-xs">
                          {rule['in-interface'] && `in:${rule['in-interface']}`}
                          {rule['out-interface'] && ` out:${rule['out-interface']}`}
                          {!rule['in-interface'] && !rule['out-interface'] && '-'}
                        </TableCell>
                        <TableCell className="text-sm text-muted-foreground max-w-[200px] truncate">
                          {rule.comment || '-'}
                        </TableCell>
                        <TableCell>
                          <Badge variant={rule.disabled === 'true' ? 'secondary' : 'default'}>
                            {rule.disabled === 'true' ? 'Disabled' : 'Active'}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-right">
                          <div className="flex justify-end gap-2">
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => handleToggle(rule)}
                            >
                              {rule.disabled === 'true' ? 'Enable' : 'Disable'}
                            </Button>
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => handleDelete(rule)}
                            >
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </div>
          </CardContent>
        </Card>
      </div>
    </>
  );
}

Index.layout = (page: React.ReactNode) => <AppLayout>{page}</AppLayout>;

export default Index;
