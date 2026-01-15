import * as React from 'react';
import { useForm } from '@inertiajs/react';
import dhcpLeases from '@/routes/dhcp-leases';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Spinner } from '@/components/ui/spinner';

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
  open: boolean;
  onOpenChange: (open: boolean) => void;
  availableIps: string[];
  editingLease?: DhcpLease | null;
}

export function DhcpLeaseFormDialog({ open, onOpenChange, availableIps, editingLease }: Props) {
  const isEditing = !!editingLease;
  
  const { data, setData, post, patch, processing, errors, reset } = useForm({
    address: editingLease?.address || '',
    'mac-address': editingLease?.['mac-address'] || '',
    comment: editingLease?.comment || '',
  });

  // Update form data when editingLease changes
  React.useEffect(() => {
    if (editingLease) {
      setData({
        address: editingLease.address || '',
        'mac-address': editingLease['mac-address'] || '',
        comment: editingLease.comment || '',
      });
    } else {
      reset();
    }
  }, [editingLease]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    if (isEditing && editingLease) {
      const encodedId = encodeURIComponent(editingLease['.id']);
      patch(`/dhcp-leases/${encodedId}`, {
        onSuccess: () => {
          reset();
          onOpenChange(false);
        },
      });
    } else {
      post(dhcpLeases.store().url, {
        onSuccess: () => {
          reset();
          onOpenChange(false);
        },
      });
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[500px]">
        <form onSubmit={handleSubmit}>
          <DialogHeader>
            <DialogTitle>{isEditing ? 'Edit DHCP Lease' : 'Add Static DHCP Lease'}</DialogTitle>
            <DialogDescription>
              {isEditing 
                ? 'Update the static DHCP lease configuration'
                : 'Create a static DHCP lease for a specific MAC address'
              }
            </DialogDescription>
          </DialogHeader>

          <div className="grid gap-4 py-4">
            <div className="grid gap-2">
              <Label>IP Address *</Label>
              {!isEditing && availableIps.length > 0 ? (
                <Select value={data.address} onValueChange={(value) => setData('address', value)}>
                  <SelectTrigger id="address">
                    <SelectValue placeholder="Select available IP address" />
                  </SelectTrigger>
                  <SelectContent className="max-h-[300px]">
                    {availableIps.map((ip) => (
                      <SelectItem key={ip} value={ip}>
                        {ip}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              ) : (
                <Input
                  id="address"
                  type="text"
                  placeholder="192.168.1.100"
                  value={data.address}
                  onChange={(e) => setData('address', e.target.value)}
                  required
                  disabled={isEditing} // Disable IP editing for existing leases
                />
              )}
              {errors.address && (
                <p className="text-sm text-destructive">{errors.address}</p>
              )}
              {!isEditing && availableIps.length > 0 && (
                <p className="text-xs text-muted-foreground">
                  {availableIps.length} available IP address(es) found
                </p>
              )}
              {isEditing && (
                <p className="text-xs text-muted-foreground">
                  IP address cannot be changed for existing leases
                </p>
              )}
            </div>

            <div className="grid gap-2">
              <Label htmlFor="mac-address">MAC Address *</Label>
              <Input
                id="mac-address"
                type="text"
                placeholder="00:11:22:33:44:55"
                value={data['mac-address']}
                onChange={(e) => setData('mac-address', e.target.value)}
                required
              />
              {errors['mac-address'] && (
                <p className="text-sm text-destructive">{errors['mac-address']}</p>
              )}
            </div>

            <div className="grid gap-2">
              <Label htmlFor="comment">Comment</Label>
              <Input
                id="comment"
                type="text"
                placeholder="Optional comment"
                value={data.comment}
                onChange={(e) => setData('comment', e.target.value)}
              />
              {errors.comment && (
                <p className="text-sm text-destructive">{errors.comment}</p>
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
              {isEditing ? 'Update Lease' : 'Add Lease'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
