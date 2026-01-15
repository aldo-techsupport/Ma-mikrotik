import { useState, useEffect } from 'react';
import { Head, router } from '@inertiajs/react';
import AppLayout from '@/layouts/app-layout';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { TableSkeleton } from '@/components/ui/table-skeleton';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { useToast } from '@/hooks/use-toast';
import { Plus, Pencil, Trash2 } from 'lucide-react';

interface Feature {
    id: number;
    name: string;
    label: string;
    endpoint: string;
    icon: string | null;
    order: number;
    is_active: boolean;
    show_in_menu: boolean;
}

interface Props {
    features: Feature[];
}

export default function FeaturesIndex({ features }: Props) {
    const { addToast } = useToast();
    const [isLoading, setIsLoading] = useState(true);
    const [showDialog, setShowDialog] = useState(false);
    const [editingFeature, setEditingFeature] = useState<Feature | null>(null);
    const [formData, setFormData] = useState({
        name: '',
        label: '',
        endpoint: '',
        icon: '',
        order: 0,
        is_active: true,
        show_in_menu: true,
    });

    useEffect(() => {
        const timer = setTimeout(() => setIsLoading(false), 500);
        return () => clearTimeout(timer);
    }, []);

    const openDialog = (feature?: Feature) => {
        if (feature) {
            setEditingFeature(feature);
            setFormData({
                name: feature.name,
                label: feature.label,
                endpoint: feature.endpoint,
                icon: feature.icon || '',
                order: feature.order,
                is_active: feature.is_active,
                show_in_menu: feature.show_in_menu,
            });
        } else {
            setEditingFeature(null);
            setFormData({
                name: '',
                label: '',
                endpoint: '',
                icon: '',
                order: features.length + 1,
                is_active: true,
                show_in_menu: true,
            });
        }
        setShowDialog(true);
    };

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();

        if (editingFeature) {
            router.patch(`/admin/features/${editingFeature.id}`, formData, {
                onSuccess: () => {
                    addToast({ title: 'Success', description: 'Feature updated successfully', variant: 'success' });
                    setShowDialog(false);
                },
                onError: () => {
                    addToast({ title: 'Error', description: 'Failed to update feature', variant: 'error' });
                },
            });
        } else {
            router.post('/admin/features', formData, {
                onSuccess: () => {
                    addToast({ title: 'Success', description: 'Feature created successfully', variant: 'success' });
                    setShowDialog(false);
                },
                onError: () => {
                    addToast({ title: 'Error', description: 'Failed to create feature', variant: 'error' });
                },
            });
        }
    };

    const handleDelete = (feature: Feature) => {
        if (!confirm(`Are you sure you want to delete ${feature.label}?`)) return;

        router.delete(`/admin/features/${feature.id}`, {
            onSuccess: () => {
                addToast({ title: 'Success', description: 'Feature deleted successfully', variant: 'success' });
            },
            onError: () => {
                addToast({ title: 'Error', description: 'Failed to delete feature', variant: 'error' });
            },
        });
    };

    return (
        <AppLayout>
            <Head title="Feature Management" />

            <div className="space-y-6 p-6">
                <div className="flex items-center justify-between">
                    <div>
                        <h1 className="text-3xl font-bold">Feature Management</h1>
                        <p className="text-muted-foreground">Manage available features for routers</p>
                    </div>
                    <Button onClick={() => openDialog()}>
                        <Plus className="mr-2 h-4 w-4" />
                        Add Feature
                    </Button>
                </div>

                <Card>
                    <CardHeader>
                        <CardTitle>Features</CardTitle>
                        <CardDescription>Configure features that can be assigned to users</CardDescription>
                    </CardHeader>
                    <CardContent>
                        {isLoading ? (
                            <TableSkeleton columns={7} rows={5} />
                        ) : (
                        <Table>
                            <TableHeader>
                                <TableRow>
                                    <TableHead>Order</TableHead>
                                    <TableHead>Name</TableHead>
                                    <TableHead>Label</TableHead>
                                    <TableHead>Endpoint</TableHead>
                                    <TableHead>Status</TableHead>
                                    <TableHead>Show in Menu</TableHead>
                                    <TableHead className="text-right">Actions</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {features.map((feature) => (
                                    <TableRow key={feature.id}>
                                        <TableCell>{feature.order}</TableCell>
                                        <TableCell className="font-mono text-sm">{feature.name}</TableCell>
                                        <TableCell className="font-medium">{feature.label}</TableCell>
                                        <TableCell className="font-mono text-sm">{feature.endpoint}</TableCell>
                                        <TableCell>
                                            <Badge variant={feature.is_active ? 'default' : 'secondary'}>
                                                {feature.is_active ? 'Active' : 'Inactive'}
                                            </Badge>
                                        </TableCell>
                                        <TableCell>
                                            <Badge variant={feature.show_in_menu ? 'default' : 'outline'}>
                                                {feature.show_in_menu ? 'Yes' : 'No'}
                                            </Badge>
                                        </TableCell>
                                        <TableCell className="text-right">
                                            <div className="flex justify-end gap-2">
                                                <Button size="sm" variant="outline" onClick={() => openDialog(feature)}>
                                                    <Pencil className="h-4 w-4" />
                                                </Button>
                                                <Button
                                                    size="sm"
                                                    variant="destructive"
                                                    onClick={() => handleDelete(feature)}
                                                >
                                                    <Trash2 className="h-4 w-4" />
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

            <Dialog open={showDialog} onOpenChange={setShowDialog}>
                <DialogContent>
                    <form onSubmit={handleSubmit}>
                        <DialogHeader>
                            <DialogTitle>{editingFeature ? 'Edit Feature' : 'Add Feature'}</DialogTitle>
                            <DialogDescription>
                                {editingFeature ? 'Update feature details' : 'Create a new feature'}
                            </DialogDescription>
                        </DialogHeader>
                        <div className="grid gap-4 py-4">
                            <div className="space-y-2">
                                <Label htmlFor="name">Name (slug)</Label>
                                <Input
                                    id="name"
                                    value={formData.name}
                                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                                    placeholder="e.g., interfaces"
                                    required
                                />
                            </div>
                            <div className="space-y-2">
                                <Label htmlFor="label">Label</Label>
                                <Input
                                    id="label"
                                    value={formData.label}
                                    onChange={(e) => setFormData({ ...formData, label: e.target.value })}
                                    placeholder="e.g., Interfaces"
                                    required
                                />
                            </div>
                            <div className="space-y-2">
                                <Label htmlFor="endpoint">Endpoint</Label>
                                <Input
                                    id="endpoint"
                                    value={formData.endpoint}
                                    onChange={(e) => setFormData({ ...formData, endpoint: e.target.value })}
                                    placeholder="e.g., /rest/interface"
                                    required
                                />
                            </div>
                            <div className="space-y-2">
                                <Label htmlFor="icon">Icon (Lucide name)</Label>
                                <Input
                                    id="icon"
                                    value={formData.icon}
                                    onChange={(e) => setFormData({ ...formData, icon: e.target.value })}
                                    placeholder="e.g., Network"
                                />
                            </div>
                            <div className="space-y-2">
                                <Label htmlFor="order">Order</Label>
                                <Input
                                    id="order"
                                    type="number"
                                    value={formData.order}
                                    onChange={(e) => setFormData({ ...formData, order: Number(e.target.value) })}
                                    required
                                />
                            </div>
                            <div className="flex items-center space-x-2">
                                <Switch
                                    id="is_active"
                                    checked={formData.is_active}
                                    onCheckedChange={(checked: boolean) => setFormData({ ...formData, is_active: checked })}
                                />
                                <Label htmlFor="is_active">Active</Label>
                            </div>
                            <div className="flex items-center space-x-2">
                                <Switch
                                    id="show_in_menu"
                                    checked={formData.show_in_menu}
                                    onCheckedChange={(checked: boolean) => setFormData({ ...formData, show_in_menu: checked })}
                                />
                                <Label htmlFor="show_in_menu">Show in Menu</Label>
                            </div>
                        </div>
                        <DialogFooter>
                            <Button type="button" variant="outline" onClick={() => setShowDialog(false)}>
                                Cancel
                            </Button>
                            <Button type="submit">{editingFeature ? 'Update' : 'Create'}</Button>
                        </DialogFooter>
                    </form>
                </DialogContent>
            </Dialog>
        </AppLayout>
    );
}
