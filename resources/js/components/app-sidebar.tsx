import { NavMain } from '@/components/nav-main';
import { NavMainSkeleton } from '@/components/nav-main-skeleton';
import { NavUser } from '@/components/nav-user';
import {
    Sidebar,
    SidebarContent,
    SidebarFooter,
    SidebarHeader,
    SidebarMenu,
    SidebarMenuButton,
    SidebarMenuItem,
} from '@/components/ui/sidebar';
import { dashboard } from '@/routes';
import { type NavItem } from '@/types';
import { Link, usePage } from '@inertiajs/react';
import * as LucideIcons from 'lucide-react';
import { LayoutGrid, Settings, Users, Package, Shield, LucideIcon } from 'lucide-react';
import { useState, useEffect } from 'react';
import AppLogo from './app-logo';
import { RouterSelector } from './router-selector';

interface SidebarFeature {
    name: string;
    label: string;
    icon: string | null;
    order: number;
}

// Map feature name to route path
const featureRouteMap: Record<string, string> = {
    interfaces: '/interfaces',
    ip_address: '/ip-address',
    queue_simple: '/queue',
    queue_tree: '/queue-tree',
    dhcp_server: '/dhcp-leases',
    firewall: '/firewall',
    website_block: '/website-block',
    ip_pool: '/ip-pool',
    logs: '/logs',
    system_resource: '/system-resource',
    system_identity: '/system-identity',
    network_monitor: '/network-monitor',
    // Add more mappings as needed
};

// Get Lucide icon component by name
const getIconComponent = (iconName: string | null): LucideIcon => {
    if (!iconName) return LayoutGrid;
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const icons = LucideIcons as any;
    const icon = icons[iconName];
    return icon || LayoutGrid;
};

const buildNavItemsFromFeatures = (features: SidebarFeature[]): NavItem[] => {
    return features
        .sort((a, b) => a.order - b.order)
        .map((feature) => ({
            title: feature.label,
            href: featureRouteMap[feature.name] || `/${feature.name.replace(/_/g, '-')}`,
            icon: getIconComponent(feature.icon),
        }));
};

const adminNavItems: NavItem[] = [
    {
        title: 'Router Management',
        href: '/admin/routers',
        icon: Settings,
    },
    {
        title: 'User Management',
        href: '/admin/users',
        icon: Users,
    },
    {
        title: 'Features',
        href: '/admin/features',
        icon: Package,
    },
    {
        title: 'User Permissions',
        href: '/admin/permissions',
        icon: Shield,
    },
];

export function AppSidebar() {
    const pageProps = usePage().props as unknown as {
        auth: { user: { role: string } };
        sidebarFeatures: SidebarFeature[];
    };
    const isAdmin = pageProps.auth?.user?.role === 'admin';
    const features = (pageProps.sidebarFeatures || []) as SidebarFeature[];
    
    // Loading state for skeleton effect
    const [isLoading, setIsLoading] = useState(true);

    useEffect(() => {
        // Simulate initial loading or wait for features to be ready
        const timer = setTimeout(() => {
            setIsLoading(false);
        }, 500);
        
        return () => clearTimeout(timer);
    }, []);

    // Build nav items: Dashboard + dynamic features
    const mainNavItems: NavItem[] = [
        {
            title: 'Dashboard',
            href: dashboard(),
            icon: LayoutGrid,
        },
        ...buildNavItemsFromFeatures(features),
    ];

    return (
        <Sidebar collapsible="icon" variant="inset">
            <SidebarHeader>
                <SidebarMenu>
                    <SidebarMenuItem>
                        <SidebarMenuButton size="lg" asChild>
                            <Link href={dashboard()} prefetch>
                                <AppLogo />
                            </Link>
                        </SidebarMenuButton>
                    </SidebarMenuItem>
                </SidebarMenu>
            </SidebarHeader>

            <SidebarContent>
                <RouterSelector />
                {isLoading ? (
                    <>
                        <NavMainSkeleton itemCount={6} />
                        {isAdmin && <NavMainSkeleton itemCount={4} />}
                    </>
                ) : (
                    <>
                        <NavMain items={mainNavItems} />
                        {isAdmin && <NavMain items={adminNavItems} />}
                    </>
                )}
            </SidebarContent>

            <SidebarFooter>
                <NavUser />
            </SidebarFooter>
        </Sidebar>
    );
}
