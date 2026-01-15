import * as React from 'react';
import { Head, router as inertiaRouter, usePage } from '@inertiajs/react';
import AppLayout from '@/layouts/app-layout';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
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
import { Plus, Pencil, Trash2, RefreshCw, Search, ArrowUpDown } from 'lucide-react';
import { QueueFormDialog } from './QueueFormDialog';
import { useToast } from '@/hooks/use-toast';
import { Toast, ToastContainer } from '@/components/ui/toast';

interface Queue {
  '.id': string;
  name: string;
  target: string;
  'max-limit': string;
  'burst-limit'?: string;
  'burst-threshold'?: string;
  'burst-time'?: string;
  priority?: string;
  comment?: string;
  disabled?: string;
  invalid?: string;
  dynamic?: string;
}

interface Router {
  id: number;
  name: string;
  host: string;
  port: number;
}

interface PageProps extends Record<string, unknown> {
  queues: Queue[];
  error?: string;
  needsRouter?: boolean;
  currentRouter?: Router;
  flash?: {
    success?: string;
    error?: string;
  };
}

export default function Index() {
  const { queues, error, flash } = usePage<PageProps>().props;
  const [isDialogOpen, setIsDialogOpen] = React.useState(false);
  const [editingQueue, setEditingQueue] = React.useState<Queue | null>(null);
  const [isRefreshing, setIsRefreshing] = React.useState(false);
  const [isLoading, setIsLoading] = React.useState(true);
  const [searchQuery, setSearchQuery] = React.useState('');
  const [sortConfig, setSortConfig] = React.useState<{
    key: keyof Queue | null;
    direction: 'asc' | 'desc';
  }>({ key: null, direction: 'asc' });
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
    if ((flash && flash.error) || error) {
      addToast({
        title: 'Error',
        description: (flash && flash.error) || error || 'An error occurred',
        variant: 'error',
      });
    }
  }, [flash, error, addToast]);

  const handleAdd = () => {
    setEditingQueue(null);
    setIsDialogOpen(true);
  };

  const handleEdit = (queue: Queue) => {
    setEditingQueue(queue);
    setIsDialogOpen(true);
  };

  const handleDelete = (queue: Queue) => {
    if (confirm(`Are you sure you want to delete queue "${queue.name}"?`)) {
      const encodedId = encodeURIComponent(queue['.id']);
      inertiaRouter.delete(`/queue/${encodedId}`, {
        preserveScroll: true,
        onError: (errors: Record<string, string>) => {
          console.error('Delete error:', errors);
          addToast({
            title: 'Error',
            description: errors.error || 'Failed to delete queue',
            variant: 'error',
          });
        },
      });
    }
  };

  const handleSort = (key: keyof Queue) => {
    setSortConfig((prev) => ({
      key,
      direction: prev.key === key && prev.direction === 'asc' ? 'desc' : 'asc',
    }));
  };

  const ipToNumber = (ip: string): number => {
    if (!ip) return 0;
    // Extract IP from target (could be "192.168.1.1" or "192.168.1.1/32")
    const ipPart = ip.split('/')[0];
    const parts = ipPart.split('.').map(Number);
    if (parts.length !== 4) return 0;
    return (parts[0] << 24) + (parts[1] << 16) + (parts[2] << 8) + parts[3];
  };

  const filteredAndSortedQueues = React.useMemo(() => {
    let filtered = queues.filter((queue) => {
      const searchLower = searchQuery.toLowerCase();
      return (
        queue.name?.toLowerCase().includes(searchLower) ||
        queue.target?.toLowerCase().includes(searchLower) ||
        queue['max-limit']?.toLowerCase().includes(searchLower) ||
        queue.comment?.toLowerCase().includes(searchLower)
      );
    });

    if (sortConfig.key) {
      filtered.sort((a, b) => {
        const aValue = a[sortConfig.key!] || '';
        const bValue = b[sortConfig.key!] || '';
        
        // Special handling for target (IP address) sorting
        if (sortConfig.key === 'target') {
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
  }, [queues, searchQuery, sortConfig]);

  const handleRefresh = async () => {
    setIsRefreshing(true);
    setIsLoading(true);
    try {
      const response = await fetch('/queue/refresh', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-CSRF-TOKEN': document.querySelector('meta[name="csrf-token"]')?.getAttribute('content') || '',
        },
      });
      
      if (response.ok) {
        // Reload the page to get fresh data
        inertiaRouter.reload({
          onFinish: () => {
            setIsRefreshing(false);
            setTimeout(() => setIsLoading(false), 300);
            addToast({
              title: 'Success',
              description: 'Queue data refreshed successfully',
              variant: 'success',
            });
          },
        });
      } else {
        const data = await response.json();
        setIsRefreshing(false);
        setIsLoading(false);
        addToast({
          title: 'Error',
          description: data.error || 'Failed to refresh data',
          variant: 'error',
        });
      }
    } catch (error) {
      setIsRefreshing(false);
      setIsLoading(false);
      addToast({
        title: 'Error',
        description: 'Failed to refresh data',
        variant: 'error',
      });
    }
  };

  return (
    <>
      <Head title="Queue Management" />

      <div className="space-y-6 p-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold tracking-tight">Queue Management</h1>
            <p className="text-muted-foreground">
              Manage Mikrotik Simple Queue rules
            </p>
          </div>
          <div className="flex gap-2">
            <Button 
              variant="outline" 
              size="icon" 
              onClick={handleRefresh}
              disabled={isRefreshing}
            >
              <RefreshCw className={`h-4 w-4 ${isRefreshing ? 'animate-spin' : ''}`} />
            </Button>
            <Button onClick={handleAdd}>
              <Plus className="mr-2 h-4 w-4" />
              Add Queue
            </Button>
          </div>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>Simple Queues</CardTitle>
            <CardDescription>
              List of all configured simple queue rules
            </CardDescription>
          </CardHeader>
          <CardContent>
            {queues.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-12 text-center">
                <p className="text-muted-foreground">No queues configured yet.</p>
                <Button onClick={handleAdd} className="mt-4">
                  <Plus className="mr-2 h-4 w-4" />
                  Add Your First Queue
                </Button>
              </div>
            ) : (
              <>
                <div className="mb-4">
                  <div className="relative">
                    <Search className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
                    <Input
                      placeholder="Search by name, target IP/MAC, limit..."
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      className="pl-8"
                    />
                  </div>
                </div>
                {isLoading ? (
                  <TableSkeleton columns={6} rows={5} />
                ) : (
                <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>
                      <Button
                        variant="ghost"
                        size="sm"
                        className="-ml-3 h-8"
                        onClick={() => handleSort('name')}
                      >
                        Name
                        <ArrowUpDown className="ml-2 h-4 w-4" />
                      </Button>
                    </TableHead>
                    <TableHead>
                      <Button
                        variant="ghost"
                        size="sm"
                        className="-ml-3 h-8"
                        onClick={() => handleSort('target')}
                      >
                        Target
                        <ArrowUpDown className="ml-2 h-4 w-4" />
                      </Button>
                    </TableHead>
                    <TableHead>
                      <Button
                        variant="ghost"
                        size="sm"
                        className="-ml-3 h-8"
                        onClick={() => handleSort('max-limit')}
                      >
                        Max Limit
                        <ArrowUpDown className="ml-2 h-4 w-4" />
                      </Button>
                    </TableHead>
                    <TableHead>
                      <Button
                        variant="ghost"
                        size="sm"
                        className="-ml-3 h-8"
                        onClick={() => handleSort('priority')}
                      >
                        Priority
                        <ArrowUpDown className="ml-2 h-4 w-4" />
                      </Button>
                    </TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredAndSortedQueues.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={6} className="text-center text-muted-foreground">
                        No matching queues found
                      </TableCell>
                    </TableRow>
                  ) : (
                    filteredAndSortedQueues.map((queue) => (
                    <TableRow key={queue['.id']}>
                      <TableCell className="font-medium">{queue.name}</TableCell>
                      <TableCell className="font-mono text-xs">{queue.target}</TableCell>
                      <TableCell className="font-mono text-xs">
                        {queue['max-limit']}
                      </TableCell>
                      <TableCell>{queue.priority || '8'}</TableCell>
                      <TableCell>
                        {queue.disabled === 'true' ? (
                          <Badge variant="secondary">Disabled</Badge>
                        ) : queue.invalid === 'true' ? (
                          <Badge variant="destructive">Invalid</Badge>
                        ) : (
                          <Badge variant="default">Active</Badge>
                        )}
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="flex justify-end gap-2">
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => handleEdit(queue)}
                          >
                            <Pencil className="h-4 w-4" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => handleDelete(queue)}
                          >
                            <Trash2 className="h-4 w-4 text-destructive" />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
                )}
              </>
            )}
          </CardContent>
        </Card>
      </div>

      <QueueFormDialog
        open={isDialogOpen}
        onOpenChange={setIsDialogOpen}
        queue={editingQueue}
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
