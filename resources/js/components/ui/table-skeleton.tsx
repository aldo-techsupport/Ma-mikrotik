import * as React from 'react';
import { Skeleton } from '@/components/ui/skeleton';
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from '@/components/ui/table';

interface TableSkeletonProps {
    columns: number;
    rows?: number;
    columnWidths?: string[];
    showHeader?: boolean;
}

export function TableSkeleton({
    columns,
    rows = 5,
    columnWidths,
    showHeader = true,
}: TableSkeletonProps) {
    const defaultWidths = ['w-32', 'w-24', 'w-20', 'w-28', 'w-16', 'w-20'];

    return (
        <Table>
            {showHeader && (
                <TableHeader>
                    <TableRow>
                        {Array.from({ length: columns }).map((_, i) => (
                            <TableHead key={i}>
                                <Skeleton className={`h-4 ${columnWidths?.[i] || defaultWidths[i % defaultWidths.length]}`} />
                            </TableHead>
                        ))}
                    </TableRow>
                </TableHeader>
            )}
            <TableBody>
                {Array.from({ length: rows }).map((_, rowIndex) => (
                    <TableRow key={rowIndex}>
                        {Array.from({ length: columns }).map((_, colIndex) => (
                            <TableCell key={colIndex}>
                                <Skeleton className={`h-4 ${columnWidths?.[colIndex] || defaultWidths[colIndex % defaultWidths.length]}`} />
                            </TableCell>
                        ))}
                    </TableRow>
                ))}
            </TableBody>
        </Table>
    );
}
