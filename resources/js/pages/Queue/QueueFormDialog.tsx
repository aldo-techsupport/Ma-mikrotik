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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Checkbox } from '@/components/ui/checkbox';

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
}

interface QueueFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  queue: Queue | null;
}

export function QueueFormDialog({ open, onOpenChange, queue }: QueueFormDialogProps) {
  const isEditing = !!queue;

  const { data, setData, post, patch, processing, errors, reset } = useForm({
    name: queue?.name || '',
    target: queue?.target || '',
    'max-limit': queue?.['max-limit'] || '',
    'burst-limit': queue?.['burst-limit'] || '',
    'burst-threshold': queue?.['burst-threshold'] || '',
    'burst-time': queue?.['burst-time'] || '',
    priority: queue?.priority || '8',
    comment: queue?.comment || '',
    disabled: queue?.disabled === 'true',
  });

  React.useEffect(() => {
    if (queue) {
      setData({
        name: queue.name || '',
        target: queue.target || '',
        'max-limit': queue['max-limit'] || '',
        'burst-limit': queue['burst-limit'] || '',
        'burst-threshold': queue['burst-threshold'] || '',
        'burst-time': queue['burst-time'] || '',
        priority: queue.priority || '8',
        comment: queue.comment || '',
        disabled: queue.disabled === 'true',
      });
    } else {
      reset();
    }
  }, [queue]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    if (isEditing) {
      patch(`/queue/${queue['.id']}`, {
        onSuccess: () => {
          onOpenChange(false);
          reset();
        },
      });
    } else {
      post('/queue', {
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
          <DialogTitle>{isEditing ? 'Edit Queue' : 'Add New Queue'}</DialogTitle>
          <DialogDescription>
            {isEditing
              ? 'Update the queue configuration below.'
              : 'Create a new simple queue rule.'}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid gap-4">
            <div className="grid gap-2">
              <Label htmlFor="name">Name *</Label>
              <Input
                id="name"
                value={data.name}
                onChange={(e) => setData('name', e.target.value)}
                placeholder="Queue name"
                required
              />
              {errors.name && <p className="text-sm text-destructive">{errors.name}</p>}
            </div>

            <div className="grid gap-2">
              <Label htmlFor="target">Target *</Label>
              <Input
                id="target"
                value={data.target}
                onChange={(e) => setData('target', e.target.value)}
                placeholder="192.168.1.100/32"
                required
              />
              {errors.target && <p className="text-sm text-destructive">{errors.target}</p>}
              <p className="text-xs text-muted-foreground">
                IP address or network (e.g., 192.168.1.100/32 or 192.168.1.0/24)
              </p>
            </div>

            <div className="grid gap-2">
              <Label htmlFor="max-limit">Max Limit *</Label>
              <Input
                id="max-limit"
                value={data['max-limit']}
                onChange={(e) => setData('max-limit', e.target.value)}
                placeholder="10M/10M"
                required
              />
              {errors['max-limit'] && (
                <p className="text-sm text-destructive">{errors['max-limit']}</p>
              )}
              <p className="text-xs text-muted-foreground">
                Format: upload/download (e.g., 10M/10M, 1M/5M)
              </p>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="grid gap-2">
                <Label htmlFor="burst-limit">Burst Limit</Label>
                <Input
                  id="burst-limit"
                  value={data['burst-limit']}
                  onChange={(e) => setData('burst-limit', e.target.value)}
                  placeholder="20M/20M"
                />
                {errors['burst-limit'] && (
                  <p className="text-sm text-destructive">{errors['burst-limit']}</p>
                )}
              </div>

              <div className="grid gap-2">
                <Label htmlFor="burst-threshold">Burst Threshold</Label>
                <Input
                  id="burst-threshold"
                  value={data['burst-threshold']}
                  onChange={(e) => setData('burst-threshold', e.target.value)}
                  placeholder="8M/8M"
                />
                {errors['burst-threshold'] && (
                  <p className="text-sm text-destructive">{errors['burst-threshold']}</p>
                )}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="grid gap-2">
                <Label htmlFor="burst-time">Burst Time</Label>
                <Input
                  id="burst-time"
                  value={data['burst-time']}
                  onChange={(e) => setData('burst-time', e.target.value)}
                  placeholder="8s/8s"
                />
                {errors['burst-time'] && (
                  <p className="text-sm text-destructive">{errors['burst-time']}</p>
                )}
              </div>

              <div className="grid gap-2">
                <Label htmlFor="priority">Priority</Label>
                <Select
                  value={data.priority}
                  onValueChange={(value) => setData('priority', value)}
                >
                  <SelectTrigger id="priority">
                    <SelectValue placeholder="Select priority" />
                  </SelectTrigger>
                  <SelectContent>
                    {[1, 2, 3, 4, 5, 6, 7, 8].map((p) => (
                      <SelectItem key={p} value={String(p)}>
                        {p} {p === 8 && '(default)'}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                {errors.priority && (
                  <p className="text-sm text-destructive">{errors.priority}</p>
                )}
              </div>
            </div>

            <div className="grid gap-2">
              <Label htmlFor="comment">Comment</Label>
              <Input
                id="comment"
                value={data.comment}
                onChange={(e) => setData('comment', e.target.value)}
                placeholder="Optional description"
              />
              {errors.comment && <p className="text-sm text-destructive">{errors.comment}</p>}
            </div>

            <div className="flex items-center space-x-2">
              <Checkbox
                id="disabled"
                checked={data.disabled}
                onCheckedChange={(checked) => setData('disabled', checked as boolean)}
              />
              <Label htmlFor="disabled" className="cursor-pointer">
                Disabled
              </Label>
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
