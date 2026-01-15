import * as React from 'react';
import { useForm } from '@inertiajs/react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Checkbox } from '@/components/ui/checkbox';

interface Router {
  id: number;
  name: string;
  host: string;
  port: number;
  username: string;
  is_active: boolean;
  verify_ssl: boolean;
  description?: string;
}

interface RouterFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  router: Router | null;
}

export function RouterFormDialog({ open, onOpenChange, router }: RouterFormDialogProps) {
  const isEditing = !!router;

  const { data, setData, post, patch, processing, errors, reset } = useForm({
    name: router?.name || '',
    host: router?.host || '',
    port: router?.port || 8728,
    protocol: (router as any)?.protocol || 'https',
    api_type: (router as any)?.api_type || 'api',
    username: router?.username || '',
    password: '',
    verify_ssl: router?.verify_ssl || false,
    is_active: router?.is_active ?? true,
    description: router?.description || '',
  });

  React.useEffect(() => {
    if (router) {
      setData({
        name: router.name || '',
        host: router.host || '',
        port: router.port || 8728,
        protocol: (router as any)?.protocol || 'https',
        api_type: (router as any)?.api_type || 'api',
        username: router.username || '',
        password: '',
        verify_ssl: router.verify_ssl || false,
        is_active: router.is_active ?? true,
        description: router.description || '',
      });
    } else {
      reset();
    }
  }, [router]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    if (isEditing) {
      patch(`/admin/routers/${router.id}`, {
        onSuccess: () => {
          onOpenChange(false);
          reset();
        },
      });
    } else {
      post('/admin/routers', {
        onSuccess: () => {
          onOpenChange(false);
          reset();
        },
      });
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-[600px]">
        <DialogHeader>
          <DialogTitle>{isEditing ? 'Edit Router' : 'Add New Router'}</DialogTitle>
          <DialogDescription>
            {isEditing
              ? 'Update the router configuration below.'
              : 'Add a new Mikrotik router to the system.'}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid gap-4">
            <div className="grid gap-2">
              <Label htmlFor="name">Router Name *</Label>
              <Input
                id="name"
                value={data.name}
                onChange={(e) => setData('name', e.target.value)}
                placeholder="Office Router"
                required
              />
              {errors.name && <p className="text-sm text-destructive">{errors.name}</p>}
            </div>

            <div className="grid gap-2">
              <Label htmlFor="api_type">API Type *</Label>
              <select
                id="api_type"
                value={data.api_type}
                onChange={(e) => {
                  const apiType = e.target.value;
                  setData({
                    ...data,
                    api_type: apiType,
                    port: apiType === 'api' ? 8728 : 443,
                  });
                }}
                className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
                required
              >
                <option value="api">Mikrotik API (Port 8728/8729)</option>
                <option value="rest">REST API (Port 443/80)</option>
              </select>
              {errors.api_type && <p className="text-sm text-destructive">{errors.api_type}</p>}
            </div>

            <div className="grid grid-cols-3 gap-4">
              <div className="col-span-2 grid gap-2">
                <Label htmlFor="host">Host/IP *</Label>
                <Input
                  id="host"
                  value={data.host}
                  onChange={(e) => setData('host', e.target.value)}
                  placeholder={data.api_type === 'api' ? '192.168.1.1 or domain.com' : 'https://192.168.1.1'}
                  required
                />
                <p className="text-xs text-muted-foreground">
                  {data.api_type === 'api' 
                    ? 'Format: 192.168.1.1 or domain.com (without protocol/port)'
                    : 'Format: https://domain.com or https://192.168.1.1 (without port)'}
                </p>
                {errors.host && <p className="text-sm text-destructive">{errors.host}</p>}
              </div>

              <div className="grid gap-2">
                <Label htmlFor="port">Port *</Label>
                <Input
                  id="port"
                  type="number"
                  value={data.port}
                  onChange={(e) => setData('port', parseInt(e.target.value))}
                  placeholder={data.api_type === 'api' ? '8728' : '443'}
                  required
                />
                <p className="text-xs text-muted-foreground">
                  {data.api_type === 'api' ? 'API port' : 'REST API port'}
                </p>
                {errors.port && <p className="text-sm text-destructive">{errors.port}</p>}
              </div>
            </div>

            {data.api_type === 'rest' && (
              <div className="grid gap-2">
                <Label htmlFor="protocol">Protocol *</Label>
                <select
                  id="protocol"
                  value={data.protocol}
                  onChange={(e) => setData('protocol', e.target.value)}
                  className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
                  required
                >
                  <option value="https">HTTPS</option>
                  <option value="http">HTTP</option>
                </select>
                {errors.protocol && <p className="text-sm text-destructive">{errors.protocol}</p>}
              </div>
            )}

            <div className="grid gap-2">
              <Label htmlFor="username">Username *</Label>
              <Input
                id="username"
                value={data.username}
                onChange={(e) => setData('username', e.target.value)}
                placeholder="admin"
                required
              />
              {errors.username && <p className="text-sm text-destructive">{errors.username}</p>}
            </div>

            <div className="grid gap-2">
              <Label htmlFor="password">
                Password {isEditing && '(leave blank to keep current)'}
              </Label>
              <Input
                id="password"
                type="password"
                value={data.password}
                onChange={(e) => setData('password', e.target.value)}
                placeholder="••••••••"
                required={!isEditing}
              />
              {errors.password && <p className="text-sm text-destructive">{errors.password}</p>}
            </div>

            <div className="grid gap-2">
              <Label htmlFor="description">Description</Label>
              <Input
                id="description"
                value={data.description}
                onChange={(e) => setData('description', e.target.value)}
                placeholder="Optional description"
              />
              {errors.description && (
                <p className="text-sm text-destructive">{errors.description}</p>
              )}
            </div>

            <div className="flex flex-col gap-3">
              <div className="flex items-center space-x-2">
                <Checkbox
                  id="verify_ssl"
                  checked={data.verify_ssl}
                  onCheckedChange={(checked) => setData('verify_ssl', checked as boolean)}
                />
                <Label htmlFor="verify_ssl" className="cursor-pointer">
                  Verify SSL Certificate
                </Label>
              </div>

              <div className="flex items-center space-x-2">
                <Checkbox
                  id="is_active"
                  checked={data.is_active}
                  onCheckedChange={(checked) => setData('is_active', checked as boolean)}
                />
                <Label htmlFor="is_active" className="cursor-pointer">
                  Active
                </Label>
              </div>
            </div>
          </div>

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              disabled={processing}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={processing}>
              {processing ? 'Saving...' : isEditing ? 'Update' : 'Create'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
