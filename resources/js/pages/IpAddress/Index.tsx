import { Head, router as inertiaRouter } from '@inertiajs/react';
import AppLayout from '@/layouts/app-layout';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { TableSkeleton } from '@/components/ui/table-skeleton';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Globe, RefreshCw, AlertCircle, Trash2 } from 'lucide-react';
import { useState, useEffect } from 'react';

interface IpAddress {
  '.id': string;
  address: string;
  interface: string;
  network: string;
  disabled?: boolean;
  invalid?: boolean;
  dynamic?: boolean;
  comment?: string;
}

interface Props {
  addresses: IpAddress[];
  router?: {
    id: number;
    name: string;
    host: string;
  };
  error?: string;
}

export default function Index({ addresses = [], router, error }: Props) {
  const [refreshing, setRefreshing] = useState(false);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const timer = setTimeout(() => setIsLoading(false), 500);
    return () => clearTimeout(timer);
  }, []);

  const handleRefresh = () => {
    setRefreshing(true);
    setIsLoading(true);
    inertiaRouter.reload({
      onFinish: () => {
        setRefreshing(false);
        setTimeout(() => setIsLoading(false), 300);
      },
    });
  };

  const handleDelete = (id: string) => {
    if (!confirm('Are you sure you want to delete this IP address?')) return;

    inertiaRouter.delete(`/ip-address/${id}`, {
      preserveScroll: true,
      onSuccess: () => {
        inertiaRouter.reload({ only: ['addresses'] });
      },
    });
  };

  return (
    <>
      <Head title="IP Address" />

      <div className="space-y-6 p-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold tracking-tight">IP Address</h1>
            <p className="text-muted-foreground">
              {router ? `Managing IP addresses on ${router.name}` : 'Manage IP addresses'}
            </p>
          </div>
          <Button onClick={handleRefresh} disabled={refreshing}>
            <RefreshCw className={`mr-2 h-4 w-4 ${refreshing ? 'animate-spin' : ''}`} />
            Refresh
          </Button>
        </div>

        {error && (
          <Card className="border-destructive">
            <CardContent className="pt-6">
              <div className="flex items-center gap-2 text-destructive">
                <AlertCircle className="h-5 w-5" />
                <p>{error}</p>
              </div>
            </CardContent>
          </Card>
        )}

        {!error && (
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Globe className="h-5 w-5" />
                IP Addresses
              </CardTitle>
              <CardDescription>
                {addresses.length} IP address{addresses.length !== 1 ? 'es' : ''} configured
              </CardDescription>
            </CardHeader>
            <CardContent>
              {isLoading ? (
                <TableSkeleton columns={6} rows={5} />
              ) : addresses.length === 0 ? (
                <p className="text-center text-muted-foreground py-8">
                  No IP addresses found. Please select a router.
                </p>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Address</TableHead>
                      <TableHead>Interface</TableHead>
                      <TableHead>Network</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead>Comment</TableHead>
                      <TableHead className="text-right">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {addresses.map((addr) => (
                      <TableRow key={addr['.id']}>
                        <TableCell className="font-mono font-medium">{addr.address}</TableCell>
                        <TableCell>
                          <Badge variant="outline">{addr.interface}</Badge>
                        </TableCell>
                        <TableCell className="font-mono text-sm">{addr.network || '-'}</TableCell>
                        <TableCell>
                          <div className="flex gap-2">
                            {addr.disabled && <Badge variant="secondary">Disabled</Badge>}
                            {addr.invalid && <Badge variant="destructive">Invalid</Badge>}
                            {addr.dynamic && <Badge variant="default">Dynamic</Badge>}
                            {!addr.disabled && !addr.invalid && !addr.dynamic && (
                              <Badge variant="default" className="bg-green-500">
                                Active
                              </Badge>
                            )}
                          </div>
                        </TableCell>
                        <TableCell className="text-sm text-muted-foreground">
                          {addr.comment || '-'}
                        </TableCell>
                        <TableCell className="text-right">
                          {!addr.dynamic && (
                            <Button
                              size="sm"
                              variant="destructive"
                              onClick={() => handleDelete(addr['.id'])}
                            >
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          )}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}
            </CardContent>
          </Card>
        )}
      </div>
    </>
  );
}

Index.layout = (page: React.ReactNode) => <AppLayout>{page}</AppLayout>;
