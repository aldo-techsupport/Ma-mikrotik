import { useState, useEffect } from 'react';
import { Head, router } from '@inertiajs/react';
import AppLayout from '@/layouts/app-layout';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { TableSkeleton } from '@/components/ui/table-skeleton';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Checkbox } from '@/components/ui/checkbox';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useToast } from '@/hooks/use-toast';
import { Shield, Plus, Trash2 } from 'lucide-react';

interface User {
    id: number;
    name: string;
    email: string;
    routers: Router[];
    permissions: Permission[];
}

interface Router {
    id: number;
    name: string;
    host: string;
}

interface Feature {
    id: number;
    name: string;
    label: string;
    endpoint: string;
    icon: string;
}

interface Permission {
    id: number;
    user_id: number;
    router_id: number;
    feature_id: number;
    feature: Feature;
    router: Router;
}

interface Props {
    users: User[];
    routers: Router[];
    features: Feature[];
}

export default function PermissionsIndex({ users, routers, features }: Props) {
    const { addToast } = useToast();
    const [isLoading, setIsLoading] = useState(true);
    const [selectedUser, setSelectedUser] = useState<User | null>(null);
    const [selectedRouter, setSelectedRouter] = useState<Router | null>(null);
    const [selectedFeatures, setSelectedFeatures] = useState<number[]>([]);
    const [showPermissionDialog, setShowPermissionDialog] = useState(false);
    const [showGrantDialog, setShowGrantDialog] = useState(false);
    const [grantUserId, setGrantUserId] = useState<number | null>(null);
    const [grantRouterId, setGrantRouterId] = useState<number | null>(null);

    useEffect(() => {
        const timer = setTimeout(() => setIsLoading(false), 500);
        return () => clearTimeout(timer);
    }, []);

    const openPermissionDialog = async (user: User, router: Router) => {
        setSelectedUser(user);
        setSelectedRouter(router);

        // Fetch current permissions
        try {
            const response = await fetch(`/admin/permissions/user/${user.id}/router/${router.id}`);
            const data = await response.json();
            setSelectedFeatures(data.feature_ids || []);
            setShowPermissionDialog(true);
        } catch (error) {
            addToast({
                title: 'Error',
                description: 'Failed to load permissions',
                variant: 'error',
            });
        }
    };

    const savePermissions = () => {
        if (!selectedUser || !selectedRouter) return;

        router.post(
            `/admin/permissions/user/${selectedUser.id}/router/${selectedRouter.id}`,
            { feature_ids: selectedFeatures },
            {
                onSuccess: () => {
                    addToast({ title: 'Success', description: 'Permissions updated successfully', variant: 'success' });
                    setShowPermissionDialog(false);
                },
                onError: () => {
                    addToast({ title: 'Error', description: 'Failed to update permissions', variant: 'error' });
                },
            }
        );
    };

    const grantRouterAccess = () => {
        if (!grantUserId || !grantRouterId) return;

        router.post(
            '/admin/permissions/grant-router-access',
            { user_id: grantUserId, router_id: grantRouterId },
            {
                onSuccess: () => {
                    addToast({ title: 'Success', description: 'Router access granted', variant: 'success' });
                    setShowGrantDialog(false);
                    setGrantUserId(null);
                    setGrantRouterId(null);
                },
                onError: () => {
                    addToast({ title: 'Error', description: 'Failed to grant access', variant: 'error' });
                },
            }
        );
    };

    const revokeRouterAccess = (userId: number, routerId: number) => {
        if (!confirm('Are you sure? This will remove all feature permissions for this router.')) return;

        router.post(
            '/admin/permissions/revoke-router-access',
            { user_id: userId, router_id: routerId },
            {
                onSuccess: () => {
                    addToast({ title: 'Success', description: 'Router access revoked', variant: 'success' });
                },
                onError: () => {
                    addToast({ title: 'Error', description: 'Failed to revoke access', variant: 'error' });
                },
            }
        );
    };

    return (
        <AppLayout>
            <Head title="User Permissions" />

            <div className="space-y-6 p-6">
                <div className="flex items-center justify-between">
                    <div>
                        <h1 className="text-3xl font-bold">User Permissions</h1>
                        <p className="text-muted-foreground">Manage user access to routers and features</p>
                    </div>
                    <Button onClick={() => setShowGrantDialog(true)}>
                        <Plus className="mr-2 h-4 w-4" />
                        Grant Router Access
                    </Button>
                </div>

                {users.map((user) => (
                    <Card key={user.id}>
                        <CardHeader>
                            <CardTitle className="flex items-center gap-2">
                                <Shield className="h-5 w-5" />
                                {user.name}
                            </CardTitle>
                            <CardDescription>{user.email}</CardDescription>
                        </CardHeader>
                        <CardContent>
                            {isLoading ? (
                                <TableSkeleton columns={4} rows={2} />
                            ) : user.routers.length === 0 ? (
                                <p className="text-sm text-muted-foreground">No router access granted</p>
                            ) : (
                                <Table>
                                    <TableHeader>
                                        <TableRow>
                                            <TableHead>Router</TableHead>
                                            <TableHead>Host</TableHead>
                                            <TableHead>Features</TableHead>
                                            <TableHead className="text-right">Actions</TableHead>
                                        </TableRow>
                                    </TableHeader>
                                    <TableBody>
                                        {user.routers.map((router) => {
                                            const routerPermissions = user.permissions.filter(
                                                (p) => p.router_id === router.id
                                            );
                                            return (
                                                <TableRow key={router.id}>
                                                    <TableCell className="font-medium">{router.name}</TableCell>
                                                    <TableCell>{router.host}</TableCell>
                                                    <TableCell>
                                                        <div className="flex flex-wrap gap-1">
                                                            {routerPermissions.length === 0 ? (
                                                                <Badge variant="outline">No features</Badge>
                                                            ) : (
                                                                routerPermissions.map((p) => (
                                                                    <Badge key={p.id} variant="secondary">
                                                                        {p.feature.label}
                                                                    </Badge>
                                                                ))
                                                            )}
                                                        </div>
                                                    </TableCell>
                                                    <TableCell className="text-right">
                                                        <div className="flex justify-end gap-2">
                                                            <Button
                                                                size="sm"
                                                                variant="outline"
                                                                onClick={() => openPermissionDialog(user, router)}
                                                            >
                                                                Manage Features
                                                            </Button>
                                                            <Button
                                                                size="sm"
                                                                variant="destructive"
                                                                onClick={() => revokeRouterAccess(user.id, router.id)}
                                                            >
                                                                <Trash2 className="h-4 w-4" />
                                                            </Button>
                                                        </div>
                                                    </TableCell>
                                                </TableRow>
                                            );
                                        })}
                                    </TableBody>
                                </Table>
                            )}
                        </CardContent>
                    </Card>
                ))}
            </div>

            {/* Permission Dialog */}
            <Dialog open={showPermissionDialog} onOpenChange={setShowPermissionDialog}>
                <DialogContent className="max-w-2xl">
                    <DialogHeader>
                        <DialogTitle>
                            Manage Features for {selectedUser?.name} on {selectedRouter?.name}
                        </DialogTitle>
                        <DialogDescription>Select which features this user can access on this router</DialogDescription>
                    </DialogHeader>
                    <div className="grid gap-4 py-4">
                        {features.map((feature) => (
                            <div key={feature.id} className="flex items-center space-x-2">
                                <Checkbox
                                    id={`feature-${feature.id}`}
                                    checked={selectedFeatures.includes(feature.id)}
                                    onCheckedChange={(checked) => {
                                        if (checked) {
                                            setSelectedFeatures([...selectedFeatures, feature.id]);
                                        } else {
                                            setSelectedFeatures(selectedFeatures.filter((id) => id !== feature.id));
                                        }
                                    }}
                                />
                                <Label htmlFor={`feature-${feature.id}`} className="flex-1 cursor-pointer">
                                    <div>
                                        <div className="font-medium">{feature.label}</div>
                                        <div className="text-sm text-muted-foreground">{feature.endpoint}</div>
                                    </div>
                                </Label>
                            </div>
                        ))}
                    </div>
                    <div className="flex justify-end gap-2">
                        <Button variant="outline" onClick={() => setShowPermissionDialog(false)}>
                            Cancel
                        </Button>
                        <Button onClick={savePermissions}>Save Permissions</Button>
                    </div>
                </DialogContent>
            </Dialog>

            {/* Grant Access Dialog */}
            <Dialog open={showGrantDialog} onOpenChange={setShowGrantDialog}>
                <DialogContent>
                    <DialogHeader>
                        <DialogTitle>Grant Router Access</DialogTitle>
                        <DialogDescription>Give a user access to a router</DialogDescription>
                    </DialogHeader>
                    <div className="grid gap-4 py-4">
                        <div className="space-y-2">
                            <Label>User</Label>
                            <Select value={grantUserId?.toString()} onValueChange={(v) => setGrantUserId(Number(v))}>
                                <SelectTrigger>
                                    <SelectValue placeholder="Select user" />
                                </SelectTrigger>
                                <SelectContent>
                                    {users.map((user) => (
                                        <SelectItem key={user.id} value={user.id.toString()}>
                                            {user.name} ({user.email})
                                        </SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                        </div>
                        <div className="space-y-2">
                            <Label>Router</Label>
                            <Select
                                value={grantRouterId?.toString()}
                                onValueChange={(v) => setGrantRouterId(Number(v))}
                            >
                                <SelectTrigger>
                                    <SelectValue placeholder="Select router" />
                                </SelectTrigger>
                                <SelectContent>
                                    {routers.map((router) => (
                                        <SelectItem key={router.id} value={router.id.toString()}>
                                            {router.name} ({router.host})
                                        </SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                        </div>
                    </div>
                    <div className="flex justify-end gap-2">
                        <Button variant="outline" onClick={() => setShowGrantDialog(false)}>
                            Cancel
                        </Button>
                        <Button onClick={grantRouterAccess}>Grant Access</Button>
                    </div>
                </DialogContent>
            </Dialog>
        </AppLayout>
    );
}
