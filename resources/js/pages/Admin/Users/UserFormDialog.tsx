import * as React from 'react';
import { useForm } from '@inertiajs/react';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Checkbox } from '@/components/ui/checkbox';
import InputError from '@/components/input-error';

interface User {
  id: number;
  name: string;
  username: string;
  email: string;
  is_admin: boolean;
}

interface Props {
  open: boolean;
  onClose: () => void;
  user?: User | null;
}

export default function UserFormDialog({ open, onClose, user }: Props) {
  const { data, setData, post, patch, processing, errors, reset } = useForm({
    name: user?.name || '',
    username: user?.username || '',
    email: user?.email || '',
    password: '',
    password_confirmation: '',
    is_admin: user?.is_admin || false,
  });

  React.useEffect(() => {
    if (user) {
      setData({
        name: user.name,
        username: user.username,
        email: user.email,
        password: '',
        password_confirmation: '',
        is_admin: user.is_admin,
      });
    } else {
      reset();
    }
  }, [user]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    if (user) {
      patch(`/admin/users/${user.id}`, {
        onSuccess: () => {
          onClose();
          reset();
        },
      });
    } else {
      post('/admin/users', {
        onSuccess: () => {
          onClose();
          reset();
        },
      });
    }
  };

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-[500px]">
        <form onSubmit={handleSubmit}>
          <DialogHeader>
            <DialogTitle>{user ? 'Edit User' : 'Add New User'}</DialogTitle>
            <DialogDescription>
              {user ? 'Update user information' : 'Create a new user account'}
            </DialogDescription>
          </DialogHeader>

          <div className="grid gap-4 py-4">
            <div className="grid gap-2">
              <Label htmlFor="name">Name</Label>
              <Input
                id="name"
                value={data.name}
                onChange={(e) => setData('name', e.target.value)}
                placeholder="John Doe"
              />
              <InputError message={errors.name} />
            </div>

            <div className="grid gap-2">
              <Label htmlFor="username">Username</Label>
              <Input
                id="username"
                value={data.username}
                onChange={(e) => setData('username', e.target.value)}
                autoComplete="off"
              />
              <InputError message={errors.username} />
            </div>

            <div className="grid gap-2">
              <Label htmlFor="email">Email</Label>
              <Input
                id="email"
                type="email"
                value={data.email}
                onChange={(e) => setData('email', e.target.value)}
                autoComplete="off"
              />
              <InputError message={errors.email} />
            </div>

            <div className="grid gap-2">
              <Label htmlFor="password">
                Password {user && '(leave blank to keep current)'}
              </Label>
              <Input
                id="password"
                type="password"
                value={data.password}
                onChange={(e) => setData('password', e.target.value)}
                autoComplete="new-password"
              />
              <InputError message={errors.password} />
            </div>

            <div className="grid gap-2">
              <Label htmlFor="password_confirmation">Confirm Password</Label>
              <Input
                id="password_confirmation"
                type="password"
                value={data.password_confirmation}
                onChange={(e) => setData('password_confirmation', e.target.value)}
                autoComplete="new-password"
              />
            </div>

            <div className="flex items-center space-x-2">
              <Checkbox
                id="is_admin"
                checked={data.is_admin}
                onCheckedChange={(checked) => setData('is_admin', checked as boolean)}
              />
              <Label htmlFor="is_admin" className="cursor-pointer">
                Administrator
              </Label>
            </div>
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit" disabled={processing}>
              {user ? 'Update' : 'Create'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
