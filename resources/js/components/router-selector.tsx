import * as React from 'react';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Label } from '@/components/ui/label';
import { router as inertiaRouter, usePage } from '@inertiajs/react';
import { useToast } from '@/hooks/use-toast';

interface Router {
  id: number;
  name: string;
  host: string;
  port: number;
}

export function RouterSelector() {
  const [routers, setRouters] = React.useState<Router[]>([]);
  const [selectedRouter, setSelectedRouter] = React.useState<number | null>(null);
  const [loading, setLoading] = React.useState(true);
  const { addToast } = useToast();
  const { props } = usePage<any>();

  React.useEffect(() => {
    // Fetch available routers
    fetch('/router/list')
      .then((res) => res.json())
      .then((data) => {
        console.log('Routers fetched:', data);
        setRouters(data);
        setLoading(false);
      })
      .catch((error) => {
        console.error('Failed to fetch routers:', error);
        setLoading(false);
      });

    // Get current selected router
    fetch('/router/current')
      .then((res) => res.json())
      .then((data) => {
        console.log('Current router:', data);
        if (data.success && data.router) {
          setSelectedRouter(data.router.id);
        }
      })
      .catch((error) => {
        console.error('Failed to fetch current router:', error);
      });
  }, []);

  const handleRouterChange = (routerId: string) => {
    const routerIdNum = parseInt(routerId);
    const router = routers.find(r => r.id === routerIdNum);
    
    // Update local state immediately for better UX
    setSelectedRouter(routerIdNum);
    
    // Use Inertia router for CSRF token handling
    inertiaRouter.post(
      '/router/select',
      { router_id: routerIdNum },
      {
        preserveState: false, // Force full reload to update sidebar
        preserveScroll: true,
        onSuccess: () => {
          console.log('Router selected successfully');
          addToast({
            title: 'Router Selected',
            description: `Switched to ${router?.name || 'router'}`,
            variant: 'success',
          });
        },
        onError: (errors) => {
          console.error('Failed to select router:', errors);
          // Revert selection on error
          setSelectedRouter(null);
          addToast({
            title: 'Error',
            description: 'Failed to select router',
            variant: 'error',
          });
        },
      }
    );
  };

  if (loading) {
    return (
      <div className="space-y-2 px-4 py-2">
        <Label className="text-xs text-muted-foreground">Loading routers...</Label>
      </div>
    );
  }

  if (routers.length === 0) {
    return (
      <div className="space-y-2 px-4 py-2">
        <Label className="text-xs text-muted-foreground">No routers available</Label>
        <p className="text-xs text-muted-foreground">Contact admin to get access</p>
      </div>
    );
  }

  return (
    <div className="space-y-2 px-4 py-2">
      <Label htmlFor="router-select" className="text-xs text-muted-foreground">
        Select Router ({routers.length} available)
      </Label>
      <Select
        value={selectedRouter?.toString() || ''}
        onValueChange={handleRouterChange}
        disabled={routers.length === 0}
      >
        <SelectTrigger id="router-select" className="w-full">
          <SelectValue placeholder="Select a router" />
        </SelectTrigger>
        <SelectContent>
          {routers.map((router) => (
            <SelectItem key={router.id} value={router.id.toString()}>
              {router.name} ({router.host}:{router.port})
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      {selectedRouter && (
        <p className="text-xs text-muted-foreground">
          Current: {routers.find(r => r.id === selectedRouter)?.name || 'Unknown'}
        </p>
      )}
    </div>
  );
}
