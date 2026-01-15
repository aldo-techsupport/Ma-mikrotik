import * as React from 'react';
import { Head, usePage } from '@inertiajs/react';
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
import { Badge } from '@/components/ui/badge';
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select';
import { RefreshCw, Search, ArrowUpDown, Activity, Wifi, WifiOff, ArrowUp, ArrowDown } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { Toast, ToastContainer } from '@/components/ui/toast';

interface NetworkUser {
    ip: string;
    mac: string;
    hostname: string;
    status: string;
    expires: string;
    upload_rate: number;
    download_rate: number;
    max_limit: string | null;
    queue_name: string | null;
    has_queue: boolean;
    bytes: string;
}

interface TrafficData {
    id: string;
    name: string;
    target: string;
    upload_rate: number;
    download_rate: number;
    max_limit: string;
    bytes: string;
    packets: string;
    disabled: boolean;
}

interface ConnectionData {
    ip: string;
    connections: number;
    tcp: number;
    udp: number;
    other: number;
    bytes_in: number;
    bytes_out: number;
}

interface Router {
    id: number;
    name: string;
}

interface PageProps extends Record<string, unknown> {
    users: NetworkUser[];
    router?: Router;
    error?: string;
    flash?: {
        success?: string;
        error?: string;
    };
}


const formatBytes = (bytes: number): string => {
    if (bytes === 0) return '0 B';
    const k = 1024;
    const sizes = ['B', 'KB', 'MB', 'GB', 'TB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
};

const formatRate = (bytesPerSecond: number): string => {
    if (bytesPerSecond === 0) return '0 bps';
    const bps = bytesPerSecond * 8; // Convert to bits
    const k = 1000;
    const sizes = ['bps', 'Kbps', 'Mbps', 'Gbps'];
    const i = Math.floor(Math.log(bps) / Math.log(k));
    return parseFloat((bps / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
};

export default function Index() {
    const { users: initialUsers, router, error, flash } = usePage<PageProps>().props;
    const [users, setUsers] = React.useState<NetworkUser[]>(initialUsers);
    const [trafficData, setTrafficData] = React.useState<TrafficData[]>([]);
    const [connectionData, setConnectionData] = React.useState<ConnectionData[]>([]);
    const [isRefreshing, setIsRefreshing] = React.useState(false);
    const [autoRefresh, setAutoRefresh] = React.useState(false);
    const [refreshInterval, setRefreshInterval] = React.useState(5);
    const [searchQuery, setSearchQuery] = React.useState('');
    const [viewMode, setViewMode] = React.useState<'users' | 'traffic' | 'connections'>('users');
    const [sortConfig, setSortConfig] = React.useState<{
        key: string;
        direction: 'asc' | 'desc';
    }>({ key: 'ip', direction: 'asc' });
    const { toasts, addToast, removeToast } = useToast();

    React.useEffect(() => {
        if (flash?.success) {
            addToast({ title: 'Success', description: flash.success, variant: 'success' });
        }
        if (flash?.error || error) {
            addToast({ title: 'Error', description: flash?.error || error || 'An error occurred', variant: 'error' });
        }
    }, [flash, error]);

    // Auto refresh effect
    React.useEffect(() => {
        let interval: NodeJS.Timeout | null = null;
        
        if (autoRefresh && router) {
            interval = setInterval(() => {
                if (viewMode === 'users') {
                    fetchUsersData();
                } else if (viewMode === 'traffic') {
                    fetchTrafficData();
                } else if (viewMode === 'connections') {
                    fetchConnectionData();
                }
            }, refreshInterval * 1000);
        }

        return () => {
            if (interval) clearInterval(interval);
        };
    }, [autoRefresh, refreshInterval, router, viewMode]);

    const fetchUsersData = async () => {
        if (!router) return;
        
        try {
            const response = await fetch('/network-monitor/users', {
                method: 'GET',
                headers: {
                    'Accept': 'application/json',
                    'X-CSRF-TOKEN': document.querySelector('meta[name="csrf-token"]')?.getAttribute('content') || '',
                },
            });

            if (response.ok) {
                const data = await response.json();
                if (data.success) {
                    setUsers(data.data);
                }
            }
        } catch (err) {
            console.error('Failed to fetch users data:', err);
        }
    };

    const fetchTrafficData = async () => {
        if (!router) return;
        
        try {
            const response = await fetch('/network-monitor/traffic', {
                method: 'GET',
                headers: {
                    'Accept': 'application/json',
                    'X-CSRF-TOKEN': document.querySelector('meta[name="csrf-token"]')?.getAttribute('content') || '',
                },
            });

            if (response.ok) {
                const data = await response.json();
                if (data.success) {
                    setTrafficData(data.data);
                }
            }
        } catch (err) {
            console.error('Failed to fetch traffic data:', err);
        }
    };

    const fetchConnectionData = async () => {
        if (!router) return;
        
        try {
            const response = await fetch('/network-monitor/connections', {
                method: 'GET',
                headers: {
                    'Accept': 'application/json',
                    'X-CSRF-TOKEN': document.querySelector('meta[name="csrf-token"]')?.getAttribute('content') || '',
                },
            });

            if (response.ok) {
                const data = await response.json();
                if (data.success) {
                    setConnectionData(data.data);
                }
            }
        } catch (err) {
            console.error('Failed to fetch connection data:', err);
        }
    };

    const handleRefresh = async () => {
        setIsRefreshing(true);
        try {
            if (viewMode === 'users') {
                await fetchUsersData();
            } else if (viewMode === 'traffic') {
                await fetchTrafficData();
            } else if (viewMode === 'connections') {
                await fetchConnectionData();
            }
            addToast({ title: 'Success', description: 'Data refreshed', variant: 'success' });
        } catch (err) {
            addToast({ title: 'Error', description: 'Failed to refresh data', variant: 'error' });
        } finally {
            setIsRefreshing(false);
        }
    };

    const handleSort = (key: string) => {
        setSortConfig((prev) => ({
            key,
            direction: prev.key === key && prev.direction === 'asc' ? 'desc' : 'asc',
        }));
    };

    const ipToNumber = (ip: string): number => {
        if (!ip) return 0;
        const parts = ip.split('.').map(Number);
        if (parts.length !== 4) return 0;
        return (parts[0] << 24) + (parts[1] << 16) + (parts[2] << 8) + parts[3];
    };

    const filteredUsers = React.useMemo(() => {
        let filtered = users.filter((user) => {
            const searchLower = searchQuery.toLowerCase();
            return (
                user.ip?.toLowerCase().includes(searchLower) ||
                user.mac?.toLowerCase().includes(searchLower) ||
                user.hostname?.toLowerCase().includes(searchLower)
            );
        });

        if (sortConfig.key) {
            filtered.sort((a, b) => {
                if (sortConfig.key === 'ip') {
                    const aNum = ipToNumber(a.ip);
                    const bNum = ipToNumber(b.ip);
                    return sortConfig.direction === 'asc' ? aNum - bNum : bNum - aNum;
                }
                if (sortConfig.key === 'upload_rate' || sortConfig.key === 'download_rate') {
                    const aVal = a[sortConfig.key as keyof NetworkUser] as number || 0;
                    const bVal = b[sortConfig.key as keyof NetworkUser] as number || 0;
                    return sortConfig.direction === 'asc' ? aVal - bVal : bVal - aVal;
                }
                const aValue = String(a[sortConfig.key as keyof NetworkUser] || '');
                const bValue = String(b[sortConfig.key as keyof NetworkUser] || '');
                return sortConfig.direction === 'asc' 
                    ? aValue.localeCompare(bValue) 
                    : bValue.localeCompare(aValue);
            });
        }

        return filtered;
    }, [users, searchQuery, sortConfig]);

    const filteredTraffic = React.useMemo(() => {
        return trafficData.filter((item) => {
            const searchLower = searchQuery.toLowerCase();
            return (
                item.name?.toLowerCase().includes(searchLower) ||
                item.target?.toLowerCase().includes(searchLower)
            );
        });
    }, [trafficData, searchQuery]);

    const filteredConnections = React.useMemo(() => {
        return connectionData.filter((item) => {
            return item.ip?.toLowerCase().includes(searchQuery.toLowerCase());
        }).sort((a, b) => {
            if (sortConfig.key === 'connections') {
                return sortConfig.direction === 'asc' 
                    ? a.connections - b.connections 
                    : b.connections - a.connections;
            }
            if (sortConfig.key === 'ip') {
                const aNum = ipToNumber(a.ip);
                const bNum = ipToNumber(b.ip);
                return sortConfig.direction === 'asc' ? aNum - bNum : bNum - aNum;
            }
            return 0;
        });
    }, [connectionData, searchQuery, sortConfig]);

    // Load data when view mode changes
    React.useEffect(() => {
        if (viewMode === 'traffic' && trafficData.length === 0) {
            fetchTrafficData();
        } else if (viewMode === 'connections' && connectionData.length === 0) {
            fetchConnectionData();
        }
    }, [viewMode]);

    return (
        <>
            <Head title="Network Monitor" />

            <div className="space-y-6 p-6">
                <div className="flex items-center justify-between">
                    <div>
                        <h1 className="text-3xl font-bold tracking-tight">Network Monitor</h1>
                        <p className="text-muted-foreground">
                            Real-time network traffic monitoring per user
                        </p>
                    </div>
                    <div className="flex items-center gap-2">
                        <Select value={viewMode} onValueChange={(v) => setViewMode(v as typeof viewMode)}>
                            <SelectTrigger className="w-[150px]">
                                <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="users">Users</SelectItem>
                                <SelectItem value="traffic">Queue Traffic</SelectItem>
                                <SelectItem value="connections">Connections</SelectItem>
                            </SelectContent>
                        </Select>
                        <Button
                            variant={autoRefresh ? 'default' : 'outline'}
                            size="sm"
                            onClick={() => setAutoRefresh(!autoRefresh)}
                        >
                            <Activity className={`h-4 w-4 mr-1 ${autoRefresh ? 'animate-pulse' : ''}`} />
                            {autoRefresh ? 'Live' : 'Auto'}
                        </Button>
                        {autoRefresh && (
                            <Select value={String(refreshInterval)} onValueChange={(v) => setRefreshInterval(Number(v))}>
                                <SelectTrigger className="w-[80px]">
                                    <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="3">3s</SelectItem>
                                    <SelectItem value="5">5s</SelectItem>
                                    <SelectItem value="10">10s</SelectItem>
                                    <SelectItem value="30">30s</SelectItem>
                                </SelectContent>
                            </Select>
                        )}
                        <Button variant="outline" size="icon" onClick={handleRefresh} disabled={isRefreshing}>
                            <RefreshCw className={`h-4 w-4 ${isRefreshing ? 'animate-spin' : ''}`} />
                        </Button>
                    </div>
                </div>

                <Card>
                    <CardHeader>
                        <CardTitle className="flex items-center gap-2">
                            <Activity className="h-5 w-5" />
                            {viewMode === 'users' && 'Network Users'}
                            {viewMode === 'traffic' && 'Queue Traffic'}
                            {viewMode === 'connections' && 'Active Connections'}
                        </CardTitle>
                        <CardDescription>
                            {viewMode === 'users' && `${filteredUsers.length} users connected`}
                            {viewMode === 'traffic' && `${filteredTraffic.length} queues`}
                            {viewMode === 'connections' && `${filteredConnections.length} unique IPs`}
                        </CardDescription>
                    </CardHeader>
                    <CardContent>
                        <div className="mb-4">
                            <div className="relative">
                                <Search className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
                                <Input
                                    placeholder="Search by IP, MAC, hostname..."
                                    value={searchQuery}
                                    onChange={(e) => setSearchQuery(e.target.value)}
                                    className="pl-8"
                                />
                            </div>
                        </div>

                        {viewMode === 'users' && <UsersTable users={filteredUsers} onSort={handleSort} sortConfig={sortConfig} />}
                        {viewMode === 'traffic' && <TrafficTable data={filteredTraffic} onSort={handleSort} sortConfig={sortConfig} />}
                        {viewMode === 'connections' && <ConnectionsTable data={filteredConnections} onSort={handleSort} sortConfig={sortConfig} />}
                    </CardContent>
                </Card>
            </div>

            <ToastContainer>
                {toasts.map((toast) => (
                    <Toast key={toast.id} {...toast} onClose={() => removeToast(toast.id)} />
                ))}
            </ToastContainer>
        </>
    );
}


// Users Table Component
function UsersTable({ users, onSort, sortConfig }: { 
    users: NetworkUser[]; 
    onSort: (key: string) => void;
    sortConfig: { key: string; direction: 'asc' | 'desc' };
}) {
    if (users.length === 0) {
        return (
            <div className="flex flex-col items-center justify-center py-12 text-center">
                <WifiOff className="h-12 w-12 text-muted-foreground mb-4" />
                <p className="text-muted-foreground">No users found</p>
            </div>
        );
    }

    return (
        <Table>
            <TableHeader>
                <TableRow>
                    <TableHead>
                        <Button variant="ghost" size="sm" className="-ml-3 h-8" onClick={() => onSort('ip')}>
                            IP Address
                            <ArrowUpDown className="ml-2 h-4 w-4" />
                        </Button>
                    </TableHead>
                    <TableHead>MAC Address</TableHead>
                    <TableHead>
                        <Button variant="ghost" size="sm" className="-ml-3 h-8" onClick={() => onSort('hostname')}>
                            Hostname
                            <ArrowUpDown className="ml-2 h-4 w-4" />
                        </Button>
                    </TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>
                        <Button variant="ghost" size="sm" className="-ml-3 h-8" onClick={() => onSort('upload_rate')}>
                            <ArrowUp className="h-4 w-4 text-green-500 mr-1" />
                            Upload
                            <ArrowUpDown className="ml-2 h-4 w-4" />
                        </Button>
                    </TableHead>
                    <TableHead>
                        <Button variant="ghost" size="sm" className="-ml-3 h-8" onClick={() => onSort('download_rate')}>
                            <ArrowDown className="h-4 w-4 text-blue-500 mr-1" />
                            Download
                            <ArrowUpDown className="ml-2 h-4 w-4" />
                        </Button>
                    </TableHead>
                    <TableHead>Queue</TableHead>
                </TableRow>
            </TableHeader>
            <TableBody>
                {users.map((user, index) => (
                    <TableRow key={user.ip || index}>
                        <TableCell className="font-mono text-sm">{user.ip}</TableCell>
                        <TableCell className="font-mono text-xs text-muted-foreground">{user.mac}</TableCell>
                        <TableCell>{user.hostname || '-'}</TableCell>
                        <TableCell>
                            {user.status === 'bound' ? (
                                <Badge variant="default" className="bg-green-500">
                                    <Wifi className="h-3 w-3 mr-1" />
                                    Active
                                </Badge>
                            ) : (
                                <Badge variant="secondary">{user.status}</Badge>
                            )}
                        </TableCell>
                        <TableCell>
                            <span className="text-green-600 font-mono text-sm">
                                {formatRate(user.upload_rate)}
                            </span>
                        </TableCell>
                        <TableCell>
                            <span className="text-blue-600 font-mono text-sm">
                                {formatRate(user.download_rate)}
                            </span>
                        </TableCell>
                        <TableCell>
                            {user.has_queue ? (
                                <Badge variant="outline">{user.queue_name}</Badge>
                            ) : (
                                <span className="text-muted-foreground text-xs">No queue</span>
                            )}
                        </TableCell>
                    </TableRow>
                ))}
            </TableBody>
        </Table>
    );
}

// Traffic Table Component
function TrafficTable({ data, onSort, sortConfig }: { 
    data: TrafficData[]; 
    onSort: (key: string) => void;
    sortConfig: { key: string; direction: 'asc' | 'desc' };
}) {
    if (data.length === 0) {
        return (
            <div className="flex flex-col items-center justify-center py-12 text-center">
                <Activity className="h-12 w-12 text-muted-foreground mb-4" />
                <p className="text-muted-foreground">No queue data available</p>
            </div>
        );
    }

    return (
        <Table>
            <TableHeader>
                <TableRow>
                    <TableHead>Name</TableHead>
                    <TableHead>Target</TableHead>
                    <TableHead>
                        <div className="flex items-center">
                            <ArrowUp className="h-4 w-4 text-green-500 mr-1" />
                            Upload Rate
                        </div>
                    </TableHead>
                    <TableHead>
                        <div className="flex items-center">
                            <ArrowDown className="h-4 w-4 text-blue-500 mr-1" />
                            Download Rate
                        </div>
                    </TableHead>
                    <TableHead>Max Limit</TableHead>
                    <TableHead>Total Bytes</TableHead>
                    <TableHead>Status</TableHead>
                </TableRow>
            </TableHeader>
            <TableBody>
                {data.map((item) => (
                    <TableRow key={item.id}>
                        <TableCell className="font-medium">{item.name}</TableCell>
                        <TableCell className="font-mono text-sm">{item.target}</TableCell>
                        <TableCell>
                            <span className="text-green-600 font-mono text-sm">
                                {formatRate(item.upload_rate)}
                            </span>
                        </TableCell>
                        <TableCell>
                            <span className="text-blue-600 font-mono text-sm">
                                {formatRate(item.download_rate)}
                            </span>
                        </TableCell>
                        <TableCell className="font-mono text-xs">{item.max_limit}</TableCell>
                        <TableCell className="font-mono text-xs">{item.bytes}</TableCell>
                        <TableCell>
                            {item.disabled ? (
                                <Badge variant="secondary">Disabled</Badge>
                            ) : (
                                <Badge variant="default">Active</Badge>
                            )}
                        </TableCell>
                    </TableRow>
                ))}
            </TableBody>
        </Table>
    );
}

// Connections Table Component
function ConnectionsTable({ data, onSort, sortConfig }: { 
    data: ConnectionData[]; 
    onSort: (key: string) => void;
    sortConfig: { key: string; direction: 'asc' | 'desc' };
}) {
    if (data.length === 0) {
        return (
            <div className="flex flex-col items-center justify-center py-12 text-center">
                <Activity className="h-12 w-12 text-muted-foreground mb-4" />
                <p className="text-muted-foreground">No connection data available</p>
            </div>
        );
    }

    return (
        <Table>
            <TableHeader>
                <TableRow>
                    <TableHead>
                        <Button variant="ghost" size="sm" className="-ml-3 h-8" onClick={() => onSort('ip')}>
                            IP Address
                            <ArrowUpDown className="ml-2 h-4 w-4" />
                        </Button>
                    </TableHead>
                    <TableHead>
                        <Button variant="ghost" size="sm" className="-ml-3 h-8" onClick={() => onSort('connections')}>
                            Connections
                            <ArrowUpDown className="ml-2 h-4 w-4" />
                        </Button>
                    </TableHead>
                    <TableHead>TCP</TableHead>
                    <TableHead>UDP</TableHead>
                    <TableHead>Other</TableHead>
                    <TableHead>
                        <div className="flex items-center">
                            <ArrowDown className="h-4 w-4 text-blue-500 mr-1" />
                            Bytes In
                        </div>
                    </TableHead>
                    <TableHead>
                        <div className="flex items-center">
                            <ArrowUp className="h-4 w-4 text-green-500 mr-1" />
                            Bytes Out
                        </div>
                    </TableHead>
                </TableRow>
            </TableHeader>
            <TableBody>
                {data.map((item, index) => (
                    <TableRow key={item.ip || index}>
                        <TableCell className="font-mono text-sm">{item.ip}</TableCell>
                        <TableCell>
                            <Badge variant="outline">{item.connections}</Badge>
                        </TableCell>
                        <TableCell className="text-muted-foreground">{item.tcp}</TableCell>
                        <TableCell className="text-muted-foreground">{item.udp}</TableCell>
                        <TableCell className="text-muted-foreground">{item.other}</TableCell>
                        <TableCell>
                            <span className="text-blue-600 font-mono text-sm">
                                {formatBytes(item.bytes_in)}
                            </span>
                        </TableCell>
                        <TableCell>
                            <span className="text-green-600 font-mono text-sm">
                                {formatBytes(item.bytes_out)}
                            </span>
                        </TableCell>
                    </TableRow>
                ))}
            </TableBody>
        </Table>
    );
}

Index.layout = (page: React.ReactNode) => <AppLayout>{page}</AppLayout>;
