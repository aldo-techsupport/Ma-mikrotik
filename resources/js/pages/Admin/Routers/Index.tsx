import * as React from 'react';
import { Head, router, usePage } from '@inertiajs/react';
import AppLayout from '@/layouts/app-layout';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { TableSkeleton } from '@/components/ui/table-skeleton';
import { Badge } from '@/components/ui/badge';
import { Plus, Pencil, Trash2, RefreshCw, Wifi } from 'lucide-react';
import { RouterFormDialog } from './RouterFormDialog';
import { useToast } from '@/hooks/use-toast';
import { Toast, ToastContainer } from '@/components/ui/toast';

interface Router {
  id: number;
  name: string;
  host: string;
  port: number;
  username: string;
  is_active: boolean;
  description?: string;
  users_count: number;
  created_at: string;
}

interface PageProps extends Record<string, unknown> {
  routers: Router[];
  flash?: {
    success?: string;
    error?: string;
  };
}

export default function Index() {
  const { routers, flash } = usePage<PageProps>().props;
  const [isDialogOpen, setIsDialogOpen] = React.useState(false);
  const [editingRouter, setEditingRouter] = React.useState<Router | null>(null);
  const [isLoading, setIsLoading] = React.useState(true);
  const { toasts, addToast, removeToast } = useToast();

  React.useEffect(() => {
    const timer = setTimeout(() => setIsLoading(false), 500);
    return () => clearTimeout(timer);
  }, []);

  React.useEffect(() => {
    if (flash && flash.success) {
      addToast({
        title: 'Success',
        description: flash.success,
        variant: 'success',
      });
    }
    if (flash && flash.error) {
      addToast({
        title: 'Error',
        description: flash.error,
        variant: 'error',
      });
    }
  }, [flash, addToast]);

  const handleAdd = () => {
    setEditingRouter(null);
    setIsDialogOpen(true);
  };

  const handleEdit = (routerItem: Router) => {
    setEditingRouter(routerItem);
    setIsDialogOpen(true);
  };

  const handleDelete = (routerItem: Router) => {
    if (confirm(`Are you sure you want to delete router "${routerItem.name}"?`)) {
      router.delete(`/admin/routers/${routerItem.id}`);
    }
  };

  const handleTest = async (routerItem: Router) => {
    try {
      const response = await fetch(`/admin/routers/${routerItem.id}/test`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-CSRF-TOKEN': document
            .querySelector('meta[name="csrf-token"]')
            ?.getAttribute('content') || '',
        },
      });

      const data = await response.json();

      if (data.success) {
        addToast({
          title: 'Connection Successful',
          description: `Connected to ${routerItem.name}`,
          variant: 'success',
        });
      } else {
        addToast({
          title: 'Connection Failed',
          description: data.message,
          variant: 'error',
        });
      }
    } catch (error) {
      addToast({
        title: 'Error',
        description: 'Failed to test connection',
        variant: 'error',
      });
    }
  };

  const handleRefresh = () => {
    setIsLoading(true);
    router.reload({
      onFinish: () => setTimeout(() => setIsLoading(false), 300),
    });
  };

  return (
    <>
      <Head title="Router Management" />

      <div className="space-y-6 p-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold tracking-tight">Router Management</h1>
            <p className="text-muted-foreground">Manage Mikrotik routers and user access</p>
          </div>
          <div className="flex gap-2">
            <Button variant="outline" size="icon" onClick={handleRefresh}>
              <RefreshCw className="h-4 w-4" />
            </Button>
            <Button onClick={handleAdd}>
              <Plus className="mr-2 h-4 w-4" />
              Add Router
            </Button>
          </div>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>Routers</CardTitle>
            <CardDescription>List of all configured Mikrotik routers</CardDescription>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <TableSkeleton columns={6} rows={4} />
            ) : routers.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-12 text-center">
                <p className="text-muted-foreground">No routers configured yet.</p>
                <Button onClick={handleAdd} className="mt-4">
                  <Plus className="mr-2 h-4 w-4" />
                  Add Your First Router
                </Button>
              </div>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Name</TableHead>
                    <TableHead>Host</TableHead>
                    <TableHead>Port</TableHead>
                    <TableHead>Users</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {routers.map((routerItem) => (
                    <TableRow key={routerItem.id}>
                      <TableCell className="font-medium">{routerItem.name}</TableCell>
                      <TableCell className="font-mono text-xs">{routerItem.host}</TableCell>
                      <TableCell>{routerItem.port}</TableCell>
                      <TableCell>
                        <Badge variant="secondary">{routerItem.users_count} users</Badge>
                      </TableCell>
                      <TableCell>
                        {routerItem.is_active ? (
                          <Badge variant="default">Active</Badge>
                        ) : (
                          <Badge variant="secondary">Inactive</Badge>
                        )}
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="flex justify-end gap-2">
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => handleTest(routerItem)}
                            title="Test Connection"
                          >
                            <Wifi className="h-4 w-4" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => handleEdit(routerItem)}
                          >
                            <Pencil className="h-4 w-4" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => handleDelete(routerItem)}
                          >
                            <Trash2 className="h-4 w-4 text-destructive" />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </CardContent>
        </Card>
      </div>

      <RouterFormDialog
        open={isDialogOpen}
        onOpenChange={setIsDialogOpen}
        router={editingRouter}
      />

      <ToastContainer>
        {toasts.map((toast) => (
          <Toast key={toast.id} {...toast} onClose={() => removeToast(toast.id)} />
        ))}
      </ToastContainer>
    </>
  );
}

Index.layout = (page: React.ReactNode) => <AppLayout>{page}</AppLayout>;
