import * as React from 'react';
import { Head, router as inertiaRouter } from '@inertiajs/react';
import AppLayout from '@/layouts/app-layout';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Plus, Trash2, RefreshCw, Shield, Pencil } from 'lucide-react';
import { WebsiteBlockFormDialog } from './WebsiteBlockFormDialog';

interface FirewallRule {
  '.id': string;
  chain?: string;
  action?: string;
  content?: string;
  comment?: string;
  disabled?: string;
}

interface DhcpLease {
  '.id': string;
  address?: string;
  'mac-address'?: string;
  'host-name'?: string;
}

interface Props {
  blocks: FirewallRule[];
  dhcpLeases: DhcpLease[];
  router?: any;
  error?: string;
}

function Index({ blocks, dhcpLeases, router: selectedRouter, error }: Props) {
  const [isFormOpen, setIsFormOpen] = React.useState(false);
  const [editingBlock, setEditingBlock] = React.useState<FirewallRule | null>(null);

  const handleRefresh = () => {
    inertiaRouter.reload();
  };

  const handleEdit = (block: FirewallRule) => {
    setEditingBlock(block);
    setIsFormOpen(true);
  };

  const handleDelete = (block: FirewallRule) => {
    const website = block.comment?.split(':')[1] || 'this website';
    if (confirm(`Delete block rule for ${website}?`)) {
      const encodedId = encodeURIComponent(block['.id']);
      inertiaRouter.delete(`/website-block/${encodedId}`, {
        preserveScroll: true,
        onError: (errors: Record<string, string>) => {
          console.error('Delete error:', errors);
          alert(`Failed to delete website block: ${errors.error || 'Unknown error'}`);
        },
      });
    }
  };

  const handleCloseForm = () => {
    setIsFormOpen(false);
    setEditingBlock(null);
  };

  const parseBlockInfo = (comment: string) => {
    const parts = comment.split(':');
    return {
      website: parts[1] || '',
      excludedIps: parts[2] ? parts[2].split(',').filter(ip => ip) : [],
    };
  };

  return (
    <>
      <Head title="Website Blocking" />
      <div className="space-y-6 p-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold">Website Blocking</h1>
            {selectedRouter && (
              <p className="text-muted-foreground">
                Connected to: {selectedRouter.name}
              </p>
            )}
          </div>
          <div className="flex gap-2">
            <Button onClick={() => setIsFormOpen(true)}>
              <Plus className="mr-2 h-4 w-4" />
              Block Website
            </Button>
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
            <div className="flex items-center gap-2">
              <Shield className="h-5 w-5" />
              <CardTitle>Blocked Websites</CardTitle>
            </div>
            <CardDescription>Manage website blocking rules with IP exceptions</CardDescription>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Website/Domain</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Excluded IPs</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {blocks.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={4} className="text-center text-muted-foreground">
                      No website blocking rules found
                    </TableCell>
                  </TableRow>
                ) : (
                  blocks.map((block) => {
                    const info = parseBlockInfo(block.comment || '');
                    const isDisabled = block.disabled === 'true';

                    return (
                      <TableRow key={block['.id']}>
                        <TableCell className="font-medium">{info.website}</TableCell>
                        <TableCell>
                          <Badge variant={isDisabled ? 'secondary' : 'destructive'}>
                            {isDisabled ? 'Disabled' : 'Active'}
                          </Badge>
                        </TableCell>
                        <TableCell>
                          {info.excludedIps.length > 0 ? (
                            <div className="flex flex-wrap gap-1">
                              {info.excludedIps.map((ip, idx) => (
                                <Badge key={idx} variant="outline" className="text-xs">
                                  {ip}
                                </Badge>
                              ))}
                            </div>
                          ) : (
                            <span className="text-sm text-muted-foreground">All IPs blocked</span>
                          )}
                        </TableCell>
                        <TableCell className="text-right">
                          <div className="flex justify-end gap-2">
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => handleEdit(block)}
                            >
                              <Pencil className="h-4 w-4" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => handleDelete(block)}
                            >
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    );
                  })
                )}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      </div>

      <WebsiteBlockFormDialog 
        open={isFormOpen} 
        onOpenChange={handleCloseForm}
        dhcpLeases={dhcpLeases}
        editingBlock={editingBlock}
      />
    </>
  );
}

Index.layout = (page: React.ReactNode) => <AppLayout>{page}</AppLayout>;

export default Index;
