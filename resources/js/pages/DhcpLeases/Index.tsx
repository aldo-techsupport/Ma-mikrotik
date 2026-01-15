import * as React from 'react';
import { Head, router as inertiaRouter } from '@inertiajs/react';
import AppLayout from '@/layouts/app-layout';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { TableSkeleton } from '@/components/ui/table-skeleton';
import { Badge } from '@/components/ui/badge';
import { Plus, Trash2, RefreshCw, Search, ArrowUpDown, Edit } from 'lucide-react';
import { DhcpLeaseFormDialog } from './DhcpLeaseFormDialog';

interface DhcpLease {
  '.id': string;
  address?: string;
  'mac-address'?: string;
  'host-name'?: string;
  status?: string;
  'server'?: string;
  comment?: string;
  disabled?: string;
  dynamic?: string;
}

interface Props {
  leases: DhcpLease[];
  availableIps: string[];
  router?: any;
  error?: string;
}

function Index({ leases, availableIps, router: selectedRouter, error }: Props) {
  const [isFormOpen, setIsFormOpen] = React.useState(false);
  const [editingLease, setEditingLease] = React.useState<DhcpLease | null>(null);
  const [isLoading, setIsLoading] = React.useState(true);
  const [searchQuery, setSearchQuery] = React.useState('');
  const [sortConfig, setSortConfig] = React.useState<{
    key: keyof DhcpLease | null;
    direction: 'asc' | 'desc';
  }>({ key: null, direction: 'asc' });

  React.useEffect(() => {
    const timer = setTimeout(() => setIsLoading(false), 500);
    return () => clearTimeout(timer);
  }, []);

  const handleRefresh = () => {
    setIsLoading(true);
    inertiaRouter.reload({
      onFinish: () => setTimeout(() => setIsLoading(false), 300),
    });
  };

  const handleSort = (key: keyof DhcpLease) => {
    setSortConfig((prev) => ({
      key,
      direction: prev.key === key && prev.direction === 'asc' ? 'desc' : 'asc',
    }));
  };

  const ipToNumber = (ip: string): number => {
    if (!ip) return 0;
    const parts = ip.split('.').map(Number);
    if (parts.length !== 4) return 0;
    return (parts[0] << 24) + (parts[1] << 16) + (parts[2] << 8) + parts[3];
  };

  const filteredAndSortedLeases = React.useMemo(() => {
    let filtered = leases.filter((lease) => {
      const searchLower = searchQuery.toLowerCase();
      return (
        lease.address?.toLowerCase().includes(searchLower) ||
        lease['mac-address']?.toLowerCase().includes(searchLower) ||
        lease['host-name']?.toLowerCase().includes(searchLower) ||
        lease.server?.toLowerCase().includes(searchLower) ||
        lease.comment?.toLowerCase().includes(searchLower)
      );
    });

    if (sortConfig.key) {
      filtered.sort((a, b) => {
        const aValue = a[sortConfig.key!] || '';
        const bValue = b[sortConfig.key!] || '';
        
        // Special handling for IP address sorting
        if (sortConfig.key === 'address') {
          const aNum = ipToNumber(aValue);
          const bNum = ipToNumber(bValue);
          return sortConfig.direction === 'asc' ? aNum - bNum : bNum - aNum;
        }
        
        // Regular string comparison for other fields
        if (aValue < bValue) return sortConfig.direction === 'asc' ? -1 : 1;
        if (aValue > bValue) return sortConfig.direction === 'asc' ? 1 : -1;
        return 0;
      });
    }

    return filtered;
  }, [leases, searchQuery, sortConfig]);

  const handleDelete = (lease: DhcpLease) => {
    if (confirm(`Delete DHCP lease for ${lease.address}?`)) {
      const encodedId = encodeURIComponent(lease['.id']);
      inertiaRouter.delete(`/dhcp-leases/${encodedId}`, {
        preserveScroll: true,
        onError: (errors: Record<string, string>) => {
          console.error('Delete error:', errors);
          alert(`Failed to delete DHCP lease: ${errors.error || 'Unknown error'}`);
        },
      });
    }
  };

  const handleEdit = (lease: DhcpLease) => {
    setEditingLease(lease);
    setIsFormOpen(true);
  };

  const handleCloseForm = () => {
    setIsFormOpen(false);
    setEditingLease(null);
  };

  return (
    <>
      <Head title="DHCP Leases" />
      <div className="space-y-6 p-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold">DHCP Leases</h1>
            {selectedRouter && (
              <p className="text-muted-foreground">
                Connected to: {selectedRouter.name}
              </p>
            )}
          </div>
          <div className="flex gap-2">
            <Button onClick={() => setIsFormOpen(true)}>
              <Plus className="mr-2 h-4 w-4" />
              Add Lease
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
            <CardTitle>Active Leases</CardTitle>
            <CardDescription>DHCP server lease information</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="mb-4">
              <div className="relative">
                <Search className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Search by IP, MAC address, hostname..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-8"
                />
              </div>
            </div>
            {isLoading ? (
              <TableSkeleton columns={7} rows={5} />
            ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>
                    <Button
                      variant="ghost"
                      size="sm"
                      className="-ml-3 h-8"
                      onClick={() => handleSort('address')}
                    >
                      IP Address
                      <ArrowUpDown className="ml-2 h-4 w-4" />
                    </Button>
                  </TableHead>
                  <TableHead>
                    <Button
                      variant="ghost"
                      size="sm"
                      className="-ml-3 h-8"
                      onClick={() => handleSort('mac-address')}
                    >
                      MAC Address
                      <ArrowUpDown className="ml-2 h-4 w-4" />
                    </Button>
                  </TableHead>
                  <TableHead>
                    <Button
                      variant="ghost"
                      size="sm"
                      className="-ml-3 h-8"
                      onClick={() => handleSort('host-name')}
                    >
                      Hostname
                      <ArrowUpDown className="ml-2 h-4 w-4" />
                    </Button>
                  </TableHead>
                  <TableHead>
                    <Button
                      variant="ghost"
                      size="sm"
                      className="-ml-3 h-8"
                      onClick={() => handleSort('server')}
                    >
                      Server
                      <ArrowUpDown className="ml-2 h-4 w-4" />
                    </Button>
                  </TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Comment</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredAndSortedLeases.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={7} className="text-center text-muted-foreground">
                      {searchQuery ? 'No matching leases found' : 'No DHCP leases found'}
                    </TableCell>
                  </TableRow>
                ) : (
                  filteredAndSortedLeases.map((lease) => (
                    <TableRow key={lease['.id']}>
                      <TableCell className="font-mono">{lease.address || '-'}</TableCell>
                      <TableCell className="font-mono">{lease['mac-address'] || '-'}</TableCell>
                      <TableCell>{lease['host-name'] || '-'}</TableCell>
                      <TableCell>{lease.server || '-'}</TableCell>
                      <TableCell>
                        <Badge variant={lease.status === 'bound' ? 'default' : 'secondary'}>
                          {lease.dynamic === 'true' ? 'Dynamic' : 'Static'}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-sm text-muted-foreground">
                        {lease.comment || '-'}
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="flex justify-end gap-1">
                          {lease.dynamic !== 'true' && (
                            <>
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => handleEdit(lease)}
                                title="Edit lease"
                              >
                                <Edit className="h-4 w-4" />
                              </Button>
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => handleDelete(lease)}
                                title="Delete lease"
                              >
                                <Trash2 className="h-4 w-4" />
                              </Button>
                            </>
                          )}
                        </div>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
            )}
          </CardContent>
        </Card>
      </div>

      <DhcpLeaseFormDialog 
        open={isFormOpen} 
        onOpenChange={handleCloseForm}
        availableIps={availableIps}
        editingLease={editingLease}
      />
    </>
  );
}

Index.layout = (page: React.ReactNode) => <AppLayout>{page}</AppLayout>;

export default Index;
