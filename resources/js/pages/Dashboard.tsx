import * as React from 'react';
import { Head } from '@inertiajs/react';
import AppLayout from '@/layouts/app-layout';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Activity, HardDrive, Cpu, Clock, Network, ScrollText } from 'lucide-react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';

interface SystemInfo {
  'board-name': string;
  version: string;
  uptime: string;
  'cpu-load': string;
  'free-memory': string;
  'total-memory': string;
  'free-hdd-space': string;
  'total-hdd-space': string;
}

interface Interface {
  '.id': string;
  name: string;
  type: string;
  running?: string;
  disabled?: string;
  'rx-byte'?: string;
  'tx-byte'?: string;
}

interface Log {
  '.id': string;
  time: string;
  topics: string;
  message: string;
}

interface Props {
  systemInfo: SystemInfo | null;
  interfaces: Interface[];
  logs: Log[];
  router?: any;
  error?: string;
}

function formatBytes(bytes: string | number): string {
  const num = typeof bytes === 'string' ? parseInt(bytes) : bytes;
  if (num === 0) return '0 B';
  const k = 1024;
  const sizes = ['B', 'KB', 'MB', 'GB', 'TB'];
  const i = Math.floor(Math.log(num) / Math.log(k));
  return Math.round((num / Math.pow(k, i)) * 100) / 100 + ' ' + sizes[i];
}

function formatUptime(uptime: string): string {
  return uptime.replace(/(\d+)w/g, '$1w ')
    .replace(/(\d+)d/g, '$1d ')
    .replace(/(\d+)h/g, '$1h ')
    .replace(/(\d+)m/g, '$1m ')
    .replace(/(\d+)s/g, '$1s');
}

interface TrafficPoint {
  time: string;
  [key: string]: number | string;
}

interface PreviousBytes {
  [key: string]: { rx: number; tx: number };
}

function Dashboard({ systemInfo, interfaces, logs, router, error }: Props) {
  const [trafficData, setTrafficData] = React.useState<Interface[]>(interfaces || []);
  const [chartData, setChartData] = React.useState<TrafficPoint[]>([]);
  const [currentSystemInfo, setCurrentSystemInfo] = React.useState<SystemInfo | null>(systemInfo);
  const [selectedInterface, setSelectedInterface] = React.useState<string>(
    interfaces && interfaces.length > 0 ? interfaces[0].name : ''
  );
  const maxDataPoints = 30; // Show last 30 seconds

  // Auto refresh system info (CPU, Memory, Storage) every 5 seconds
  React.useEffect(() => {
    if (!router) return;

    const systemInfoInterval = setInterval(async () => {
      try {
        const response = await fetch('/dashboard/system-info');
        const data = await response.json();
        if (data.success && data.data) {
          setCurrentSystemInfo(data.data);
        }
      } catch (error) {
        console.error('Failed to fetch system info:', error);
      }
    }, 5000); // Update every 5 seconds (reduced from 1s for better performance)

    return () => clearInterval(systemInfoInterval);
  }, [router]);

  // Auto refresh traffic every 3 seconds
  React.useEffect(() => {
    if (!router) return;

    // Initialize previous bytes using ref to avoid re-render
    const prevBytesRef: PreviousBytes = {};
    if (interfaces && Array.isArray(interfaces)) {
      interfaces.forEach((iface) => {
        prevBytesRef[iface.name] = {
          rx: parseInt(iface['rx-byte'] || '0'),
          tx: parseInt(iface['tx-byte'] || '0'),
        };
      });
    }

    // Update traffic every 3 seconds
    const trafficInterval = setInterval(async () => {
      try {
        const response = await fetch('/dashboard/traffic');
        const data = await response.json();
        if (data.success && Array.isArray(data.data)) {
          setTrafficData(data.data);
          
          // Calculate rate (bytes per 3 seconds, then convert to per second)
          const now = new Date();
          const newPoint: TrafficPoint = {
            time: now.toLocaleTimeString('en-US', { hour12: false, hour: '2-digit', minute: '2-digit', second: '2-digit' }),
          };
          
          data.data.forEach((iface: Interface) => {
            const currentRx = parseInt(iface['rx-byte'] || '0');
            const currentTx = parseInt(iface['tx-byte'] || '0');
            
            // Calculate rate (difference from previous)
            const prevRx = prevBytesRef[iface.name]?.rx || currentRx;
            const prevTx = prevBytesRef[iface.name]?.tx || currentTx;
            
            const rxRate = Math.max(0, (currentRx - prevRx) / 3); // bytes per second (divided by 3)
            const txRate = Math.max(0, (currentTx - prevTx) / 3);
            
            // Convert to Mbps (Megabits per second)
            const rxMbps = (rxRate * 8 / 1024 / 1024).toFixed(2);
            const txMbps = (txRate * 8 / 1024 / 1024).toFixed(2);
            
            newPoint[`${iface.name}-tx`] = parseFloat(txMbps);
            newPoint[`${iface.name}-rx`] = parseFloat(rxMbps);
            
            // Store current as previous for next iteration
            prevBytesRef[iface.name] = {
              rx: currentRx,
              tx: currentTx,
            };
          });
          
          setChartData((prev) => {
            const updated = [...prev, newPoint];
            return updated.slice(-maxDataPoints);
          });
        }
      } catch (error) {
        console.error('Failed to fetch traffic:', error);
      }
    }, 3000); // Update every 3 seconds

    return () => clearInterval(trafficInterval);
  }, [router]);

  if (error) {
    return (
      <>
        <Head title="Dashboard" />
        <div className="space-y-6 p-6">
          <div>
            <h1 className="text-3xl font-bold">Dashboard</h1>
          </div>
          <div className="rounded-lg border border-destructive bg-destructive/10 p-4">
            <p className="text-destructive">{error}</p>
          </div>
        </div>
      </>
    );
  }

  const cpuLoad = currentSystemInfo?.['cpu-load'] ? parseInt(currentSystemInfo['cpu-load']) : 0;
  const freeMemory = currentSystemInfo?.['free-memory'] ? parseInt(currentSystemInfo['free-memory']) : 0;
  const totalMemory = currentSystemInfo?.['total-memory'] ? parseInt(currentSystemInfo['total-memory']) : 1;
  const memoryUsage = Math.round(((totalMemory - freeMemory) / totalMemory) * 100);

  const freeHdd = currentSystemInfo?.['free-hdd-space'] ? parseInt(currentSystemInfo['free-hdd-space']) : 0;
  const totalHdd = currentSystemInfo?.['total-hdd-space'] ? parseInt(currentSystemInfo['total-hdd-space']) : 1;
  const hddUsage = Math.round(((totalHdd - freeHdd) / totalHdd) * 100);

  return (
    <>
      <Head title="Dashboard" />
      <div className="space-y-6 p-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold">Dashboard</h1>
            {router && (
              <p className="text-muted-foreground">
                Connected to: {router.name}
              </p>
            )}
          </div>
        </div>

        {/* System Info Cards */}
        {currentSystemInfo && (
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">CPU Load</CardTitle>
                <Cpu className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{cpuLoad}%</div>
                <div className="mt-2 h-2 w-full rounded-full bg-secondary">
                  <div
                    className="h-2 rounded-full bg-primary transition-all"
                    style={{ width: `${cpuLoad}%` }}
                  />
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Memory</CardTitle>
                <Activity className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{memoryUsage}%</div>
                <p className="text-xs text-muted-foreground">
                  {formatBytes(totalMemory - freeMemory)} / {formatBytes(totalMemory)}
                </p>
                <div className="mt-2 h-2 w-full rounded-full bg-secondary">
                  <div
                    className="h-2 rounded-full bg-primary transition-all"
                    style={{ width: `${memoryUsage}%` }}
                  />
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Storage</CardTitle>
                <HardDrive className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{hddUsage}%</div>
                <p className="text-xs text-muted-foreground">
                  {formatBytes(totalHdd - freeHdd)} / {formatBytes(totalHdd)}
                </p>
                <div className="mt-2 h-2 w-full rounded-full bg-secondary">
                  <div
                    className="h-2 rounded-full bg-primary transition-all"
                    style={{ width: `${hddUsage}%` }}
                  />
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Uptime</CardTitle>
                <Clock className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-lg font-bold">{formatUptime(currentSystemInfo.uptime)}</div>
                <p className="text-xs text-muted-foreground">
                  {currentSystemInfo['board-name']} • {currentSystemInfo.version}
                </p>
              </CardContent>
            </Card>
          </div>
        )}

        {/* Traffic Monitor and Logs - Side by Side */}
        <div className="grid gap-6 lg:grid-cols-3">
          {/* Traffic Monitor - 2 columns */}
          <Card className="lg:col-span-2">
            <CardHeader>
              <div className="flex items-center gap-2">
                <Network className="h-5 w-5" />
                <CardTitle>Traffic</CardTitle>
              </div>
              <CardDescription>Interface traffic statistics</CardDescription>
            </CardHeader>
            <CardContent>
              {/* Interface Selector and Status */}
              <div className="mb-4 flex flex-col gap-4">
                <div className="flex items-center gap-4">
                  <Select value={selectedInterface} onValueChange={setSelectedInterface}>
                    <SelectTrigger className="w-[200px]">
                      <SelectValue placeholder="Select interface" />
                    </SelectTrigger>
                    <SelectContent>
                      {Array.isArray(trafficData) && trafficData.map((iface) => (
                        <SelectItem key={iface['.id']} value={iface.name}>
                          {iface.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>

                  {/* Show selected interface info */}
                  {Array.isArray(trafficData) && trafficData.filter(iface => iface.name === selectedInterface).map((iface) => {
                    const isRunning = iface.running === 'true';
                    const isDisabled = iface.disabled === 'true';
                    const rxBytes = iface['rx-byte'] ? parseInt(iface['rx-byte']) : 0;
                    const txBytes = iface['tx-byte'] ? parseInt(iface['tx-byte']) : 0;

                    return (
                      <div key={iface['.id']} className="flex items-center gap-3">
                        <Badge variant={isRunning ? 'default' : 'secondary'} className="text-xs">
                          {isDisabled ? 'Disabled' : isRunning ? 'UP' : 'DOWN'}
                        </Badge>
                        <div className="flex gap-3 text-xs">
                          <span className="text-muted-foreground">
                            Tx: <span className="font-mono font-medium">{formatBytes(txBytes)}</span>
                          </span>
                          <span className="text-muted-foreground">
                            Rx: <span className="font-mono font-medium">{formatBytes(rxBytes)}</span>
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Line Chart */}
              <div className="h-[300px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={chartData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#333" />
                    <XAxis 
                      dataKey="time" 
                      stroke="#888"
                      style={{ fontSize: '12px' }}
                    />
                    <YAxis 
                      stroke="#888"
                      style={{ fontSize: '12px' }}
                      label={{ value: 'Mbps', angle: -90, position: 'insideLeft' }}
                    />
                    <Tooltip 
                      contentStyle={{ 
                        backgroundColor: '#1f1f1f', 
                        border: '1px solid #333',
                        borderRadius: '6px'
                      }}
                    />
                    <Legend />
                    <Line 
                      type="monotone" 
                      dataKey={`${selectedInterface}-tx`}
                      stroke="#3b82f6"
                      strokeWidth={2}
                      dot={false}
                      name="Tx"
                    />
                    <Line 
                      type="monotone" 
                      dataKey={`${selectedInterface}-rx`}
                      stroke="#ef4444"
                      strokeWidth={2}
                      dot={false}
                      name="Rx"
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </CardContent>
          </Card>

          {/* System Logs - 1 column */}
          <Card>
            <CardHeader>
              <div className="flex items-center gap-2">
                <ScrollText className="h-5 w-5" />
                <CardTitle>System Log</CardTitle>
              </div>
            </CardHeader>
            <CardContent>
              <div className="space-y-2">
                {!Array.isArray(logs) || logs.length === 0 ? (
                  <p className="text-center text-sm text-muted-foreground">No logs</p>
                ) : (
                  logs.slice(0, 10).map((log) => (
                    <div
                      key={log['.id']}
                      className="space-y-1 rounded-lg border p-2 text-xs"
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-mono text-muted-foreground">{log.time}</span>
                        <Badge variant="outline" className="text-xs">{log.topics}</Badge>
                      </div>
                      <p className="text-muted-foreground">{log.message}</p>
                    </div>
                  ))
                )}
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </>
  );
}

Dashboard.layout = (page: React.ReactNode) => <AppLayout>{page}</AppLayout>;

export default Dashboard;
