import * as React from 'react';
import { useForm } from '@inertiajs/react';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Checkbox } from '@/components/ui/checkbox';
import { Spinner } from '@/components/ui/spinner';
import { ScrollArea } from '@/components/ui/scroll-area';

interface DhcpLease {
  '.id': string;
  address?: string;
  'mac-address'?: string;
  'host-name'?: string;
}

interface FirewallRule {
  '.id': string;
  chain?: string;
  action?: string;
  content?: string;
  comment?: string;
  disabled?: string;
}

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  dhcpLeases: DhcpLease[];
  editingBlock?: FirewallRule | null;
}

export function WebsiteBlockFormDialog({ open, onOpenChange, dhcpLeases, editingBlock }: Props) {
  const isEditing = !!editingBlock;
  
  // Parse editing block data
  const parseBlockInfo = (comment: string) => {
    const parts = comment.split(':');
    return {
      website: parts[1] || '',
      excludedIps: parts[2] ? parts[2].split(',').filter(ip => ip) : [],
    };
  };

  const initialData = React.useMemo(() => {
    if (editingBlock?.comment) {
      const info = parseBlockInfo(editingBlock.comment);
      return {
        website: info.website,
        excluded_ips: info.excludedIps,
      };
    }
    return {
      website: '',
      excluded_ips: [] as string[],
    };
  }, [editingBlock]);

  const { data, setData, post, put, processing, errors, reset } = useForm(initialData);

  // Update form data when editing block changes
  React.useEffect(() => {
    if (editingBlock?.comment) {
      const info = parseBlockInfo(editingBlock.comment);
      setData({
        website: info.website,
        excluded_ips: info.excludedIps,
      });
    } else {
      reset();
    }
  }, [editingBlock]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    if (isEditing && editingBlock) {
      put(`/website-block/${editingBlock['.id']}`, {
        onSuccess: () => {
          reset();
          onOpenChange(false);
        },
      });
    } else {
      post('/website-block', {
        onSuccess: () => {
          reset();
          onOpenChange(false);
        },
      });
    }
  };

  const toggleIp = (ip: string) => {
    setData('excluded_ips', 
      data.excluded_ips.includes(ip)
        ? data.excluded_ips.filter(i => i !== ip)
        : [...data.excluded_ips, ip]
    );
  };

  const toggleAll = (e: React.MouseEvent) => {
    e.preventDefault();
    const allIps = dhcpLeases.map(lease => lease.address).filter((ip): ip is string => !!ip);
    
    if (data.excluded_ips.length === allIps.length) {
      setData('excluded_ips', []);
    } else {
      setData('excluded_ips', allIps);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[600px]">
        <form onSubmit={handleSubmit}>
          <DialogHeader>
            <DialogTitle>{isEditing ? 'Edit Website Block' : 'Block Website'}</DialogTitle>
            <DialogDescription>
              {isEditing 
                ? 'Update excluded IPs for this website block rule'
                : 'Block access to a website for all IPs, with optional exceptions'
              }
            </DialogDescription>
          </DialogHeader>

          <div className="grid gap-4 py-4">
            <div className="grid gap-2">
              <Label htmlFor="website">Website/Domain *</Label>
              <Input
                id="website"
                type="text"
                placeholder="facebook.com or youtube.com"
                value={data.website}
                onChange={(e) => setData('website', e.target.value)}
                disabled={isEditing}
                required
              />
              {errors.website && (
                <p className="text-sm text-destructive">{errors.website}</p>
              )}
              <p className="text-xs text-muted-foreground">
                Enter domain name without http:// or https://
              </p>
            </div>

            <div className="grid gap-2">
              <div className="flex items-center justify-between">
                <Label>Excluded IPs (won't be blocked)</Label>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={toggleAll}
                >
                  {data.excluded_ips.length === dhcpLeases.length ? 'Unselect All' : 'Select All'}
                </Button>
              </div>
              
              {dhcpLeases.length === 0 ? (
                <p className="text-sm text-muted-foreground">No DHCP leases found</p>
              ) : (
                <ScrollArea className="h-[300px] rounded-md border p-4">
                  <div className="space-y-2">
                    {dhcpLeases.map((lease) => {
                      const ip = lease.address || '';
                      if (!ip) return null;
                      
                      const isChecked = data.excluded_ips.includes(ip);
                      
                      return (
                        <div
                          key={lease['.id']}
                          className="flex items-center space-x-3 rounded-lg border p-3 hover:bg-accent"
                        >
                          <Checkbox
                            checked={isChecked}
                            onCheckedChange={() => toggleIp(ip)}
                          />
                          <div 
                            className="flex-1 cursor-pointer"
                            onClick={() => toggleIp(ip)}
                          >
                            <p className="font-mono text-sm font-medium">{ip}</p>
                            {lease['host-name'] && (
                              <p className="text-xs text-muted-foreground">{lease['host-name']}</p>
                            )}
                          </div>
                          <p className="text-xs text-muted-foreground font-mono">
                            {lease['mac-address']}
                          </p>
                        </div>
                      );
                    })}
                  </div>
                </ScrollArea>
              )}
              
              {data.excluded_ips.length > 0 && (
                <p className="text-xs text-muted-foreground">
                  {data.excluded_ips.length} IP(s) will NOT be blocked
                </p>
              )}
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
              {processing && <Spinner className="mr-2 h-4 w-4" />}
              {isEditing ? 'Update' : 'Block Website'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
