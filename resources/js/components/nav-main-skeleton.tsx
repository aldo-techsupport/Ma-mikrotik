import {
    SidebarGroup,
    SidebarGroupLabel,
    SidebarMenu,
    SidebarMenuItem,
} from '@/components/ui/sidebar';
import { Skeleton } from '@/components/ui/skeleton';

interface NavMainSkeletonProps {
    itemCount?: number;
    showLabel?: boolean;
}

export function NavMainSkeleton({ itemCount = 5, showLabel = true }: NavMainSkeletonProps) {
    return (
        <SidebarGroup className="px-2 py-0">
            {showLabel && (
                <SidebarGroupLabel>
                    <Skeleton className="h-4 w-16" />
                </SidebarGroupLabel>
            )}
            <SidebarMenu>
                {Array.from({ length: itemCount }).map((_, index) => (
                    <SidebarMenuItem key={index}>
                        <div className="flex items-center gap-3 px-3 py-2">
                            <Skeleton className="h-4 w-4 rounded" />
                            <Skeleton className="h-4 w-24" />
                        </div>
                    </SidebarMenuItem>
                ))}
            </SidebarMenu>
        </SidebarGroup>
    );
}
