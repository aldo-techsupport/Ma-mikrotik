import { Head, router as inertiaRouter } from '@inertiajs/react';
import AppLayout from '@/layouts/app-layout';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { TableSkeleton } from '@/components/ui/table-skeleton';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Network, RefreshCw, AlertCircle } from 'lucide-react';
import { useState, useEffect } from 'react';

interface MikrotikInterface {
  '.id': string;
  name: string;
  type: string;
  'mac-address'?: string;
  'last-link-up-time'?: string;
  'link-downs'?: string;
  running?: boolean;
  disabled?: boolean;
  comment?: string;
}

interface Props {
  interfaces: MikrotikInterface[];
  router?: {
    id: number;
    name: string;
    host: string;
  };
  error?: string;
}

export default function Index({ interfaces = [], router, error }: Props) {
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

  const toggleInterface = (interfaceId: string, currentDisabled: boolean) => {
    inertiaRouter.patch(
      `/interfaces/${interfaceId}`,
      { disabled: !currentDisabled },
      {
        preserveScroll: true,
        onSuccess: () => {
          inertiaRouter.reload({ only: ['interfaces'] });
        },
      }
    );
  };

  return (
    <>
      <Head title="Interfaces" />

      <div className="space-y-6 p-6 p-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold tracking-tight">Interfaces</h1>
            <p className="text-muted-foreground">
              {router ? `Managing interfaces on ${router.name}` : 'Manage network interfaces'}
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
                <Network className="h-5 w-5" />
                Network Interfaces
              </CardTitle>
              <CardDescription>
                {interfaces.length} interface{interfaces.length !== 1 ? 's' : ''} found
              </CardDescription>
            </CardHeader>
            <CardContent>
              {isLoading ? (
                <TableSkeleton columns={6} rows={5} />
              ) : interfaces.length === 0 ? (
                <p className="text-center text-muted-foreground py-8">
                  No interfaces found. Please select a router.
                </p>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Name</TableHead>
                      <TableHead>Type</TableHead>
                      <TableHead>MAC Address</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead>Comment</TableHead>
                      <TableHead className="text-right">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {interfaces.map((iface) => (
                      <TableRow key={iface['.id']}>
                        <TableCell className="font-medium">{iface.name}</TableCell>
                        <TableCell>
                          <Badge variant="outline">{iface.type}</Badge>
                        </TableCell>
                        <TableCell className="font-mono text-sm">
                          {iface['mac-address'] || '-'}
                        </TableCell>
                        <TableCell>
                          <div className="flex gap-2">
                            {iface.disabled ? (
                              <Badge variant="secondary">Disabled</Badge>
                            ) : iface.running ? (
                              <Badge variant="default" className="bg-green-500">
                                Running
                              </Badge>
                            ) : (
                              <Badge variant="destructive">Down</Badge>
                            )}
                          </div>
                        </TableCell>
                        <TableCell className="text-sm text-muted-foreground">
                          {iface.comment || '-'}
                        </TableCell>
                        <TableCell className="text-right">
                          <Button
                            size="sm"
                            variant={iface.disabled ? 'default' : 'outline'}
                            onClick={() => toggleInterface(iface['.id'], iface.disabled || false)}
                          >
                            {iface.disabled ? 'Enable' : 'Disable'}
                          </Button>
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
