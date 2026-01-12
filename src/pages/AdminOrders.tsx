import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import { Ticket, Search, Filter, Loader2, Calendar, User, Mail, CreditCard } from 'lucide-react';
import { format } from 'date-fns';
import { DashboardLayout } from '@/components/DashboardLayout';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select";
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { useToast } from '@/hooks/use-toast';
import type { OrderWithShow, Profile } from '@/types/database';

interface OrderWithUser extends OrderWithShow {
    profile?: Profile;
}

export default function AdminOrders() {
    const { user, isAdmin, loading: authLoading } = useAuth();
    const navigate = useNavigate();
    const { toast } = useToast();

    const [orders, setOrders] = useState<OrderWithUser[]>([]);
    const [loading, setLoading] = useState(true);
    const [searchQuery, setSearchQuery] = useState('');
    const [statusFilter, setStatusFilter] = useState<string>('all');

    useEffect(() => {
        if (!authLoading) {
            if (!user) {
                navigate('/auth');
            } else if (!isAdmin) {
                toast({
                    title: 'Access Denied',
                    description: 'You do not have admin privileges',
                    variant: 'destructive',
                });
                navigate('/');
            }
        }
    }, [user, isAdmin, authLoading, navigate, toast]);

    useEffect(() => {
        if (isAdmin) {
            fetchOrders();
        }
    }, [isAdmin]);

    const fetchOrders = async () => {
        try {
            // Fetch all orders with show details
            const { data: ordersData, error: ordersError } = await supabase
                .from('orders')
                .select(`
          *,
          shows (*)
        `)
                .order('created_at', { ascending: false });

            if (ordersError) throw ordersError;

            // Fetch all profiles to map user details
            // Note: In a large app, we'd join or fetch only needed profiles. 
            // For this scale, fetching all is okay, or we could fetch unique user_ids from orders.
            const userIds = Array.from(new Set((ordersData || []).map(o => o.user_id)));

            const { data: profilesData, error: profilesError } = await supabase
                .from('profiles')
                .select('*')
                .in('id', userIds);

            if (profilesError) throw profilesError;

            const ordersWithUsers = (ordersData || []).map(order => ({
                ...order,
                profile: profilesData?.find(p => p.id === order.user_id)
            }));

            setOrders(ordersWithUsers);
        } catch (error) {
            console.error('Error fetching orders:', error);
            toast({
                title: 'Error',
                description: 'Failed to fetch orders',
                variant: 'destructive',
            });
        } finally {
            setLoading(false);
        }
    };

    const filteredOrders = orders.filter(order => {
        const query = searchQuery.toLowerCase();
        const userEmail = order.profile?.email?.toLowerCase() || '';
        const userName = order.profile?.full_name?.toLowerCase() || '';
        const showTitle = order.shows?.title?.toLowerCase() || '';
        const ref = order.payment_reference?.toLowerCase() || '';

        const matchesSearch =
            userEmail.includes(query) ||
            userName.includes(query) ||
            showTitle.includes(query) ||
            ref.includes(query);

        const matchesStatus = statusFilter === 'all' || order.payment_status === statusFilter;

        return matchesSearch && matchesStatus;
    });

    const getStatusBadge = (status: string) => {
        switch (status) {
            case 'completed':
                return <Badge className="bg-success/20 text-success border-success/30">Completed</Badge>;
            case 'pending':
                return <Badge className="bg-warning/20 text-warning border-warning/30">Pending</Badge>;
            case 'failed':
                return <Badge className="bg-destructive/20 text-destructive border-destructive/30">Failed</Badge>;
            default:
                return <Badge variant="outline">{status}</Badge>;
        }
    };

    if (authLoading) {
        return (
            <div className="min-h-screen bg-background flex items-center justify-center">
                <Loader2 className="w-8 h-8 animate-spin text-primary" />
            </div>
        );
    }

    return (
        <DashboardLayout>
            <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                className="mb-8"
            >
                <h1 className="text-3xl font-bold text-foreground mb-2">All Tickets</h1>
                <p className="text-muted-foreground">View and manage all user tickets and orders</p>
            </motion.div>

            {/* Filters */}
            <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.1 }}
                className="flex flex-col md:flex-row gap-4 mb-6"
            >
                <div className="relative flex-1">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                    <Input
                        placeholder="Search by user, show, or reference..."
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        className="pl-10"
                    />
                </div>
                <div className="w-full md:w-48">
                    <Select value={statusFilter} onValueChange={setStatusFilter}>
                        <SelectTrigger>
                            <SelectValue placeholder="Filter by status" />
                        </SelectTrigger>
                        <SelectContent>
                            <SelectItem value="all">All Statuses</SelectItem>
                            <SelectItem value="completed">Completed</SelectItem>
                            <SelectItem value="pending">Pending</SelectItem>
                            <SelectItem value="failed">Failed</SelectItem>
                        </SelectContent>
                    </Select>
                </div>
            </motion.div>

            {/* Orders List */}
            <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.2 }}
            >
                {loading ? (
                    <div className="flex justify-center py-12">
                        <Loader2 className="w-8 h-8 animate-spin text-primary" />
                    </div>
                ) : filteredOrders.length > 0 ? (
                    <div className="glass rounded-xl overflow-hidden">
                        <div className="overflow-x-auto">
                            <table className="w-full text-sm text-left">
                                <thead className="text-xs text-muted-foreground uppercase bg-secondary/50">
                                    <tr>
                                        <th className="px-6 py-4">User</th>
                                        <th className="px-6 py-4">Show</th>
                                        <th className="px-6 py-4">Ticket Info</th>
                                        <th className="px-6 py-4">Amount</th>
                                        <th className="px-6 py-4">Status</th>
                                        <th className="px-6 py-4">Date</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-border">
                                    {filteredOrders.map((order) => (
                                        <tr key={order.id} className="hover:bg-secondary/20 transition-colors">
                                            <td className="px-6 py-4">
                                                <div className="flex items-center gap-3">
                                                    <div className="w-8 h-8 rounded-full bg-primary/20 flex items-center justify-center">
                                                        <User className="w-4 h-4 text-primary" />
                                                    </div>
                                                    <div>
                                                        <p className="font-medium text-foreground">{order.profile?.full_name || 'Unknown'}</p>
                                                        <p className="text-xs text-muted-foreground">{order.profile?.email}</p>
                                                    </div>
                                                </div>
                                            </td>
                                            <td className="px-6 py-4">
                                                <div className="flex items-center gap-2">
                                                    <img
                                                        src={order.shows.image_url || '/placeholder.svg'}
                                                        alt=""
                                                        className="w-8 h-8 rounded object-cover"
                                                    />
                                                    <span className="font-medium text-foreground">{order.shows.title}</span>
                                                </div>
                                            </td>
                                            <td className="px-6 py-4">
                                                <div className="space-y-1">
                                                    <Badge variant="outline" className="capitalize">{order.tier}</Badge>
                                                    <p className="text-xs text-muted-foreground">Qty: {order.quantity}</p>
                                                </div>
                                            </td>
                                            <td className="px-6 py-4">
                                                <div className="font-medium">₦{Number(order.total_amount).toLocaleString()}</div>
                                                {order.payment_reference && (
                                                    <div className="text-xs font-mono text-muted-foreground mt-1 truncate max-w-[100px]" title={order.payment_reference}>
                                                        {order.payment_reference}
                                                    </div>
                                                )}
                                            </td>
                                            <td className="px-6 py-4">
                                                {getStatusBadge(order.payment_status)}
                                            </td>
                                            <td className="px-6 py-4 text-muted-foreground">
                                                {format(new Date(order.created_at), 'MMM d, yyyy')}
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    </div>
                ) : (
                    <div className="text-center py-16 glass rounded-2xl">
                        <Ticket className="w-16 h-16 text-muted-foreground mx-auto mb-4" />
                        <h3 className="text-xl font-semibold text-foreground mb-2">No tickets found</h3>
                        <p className="text-muted-foreground">
                            {searchQuery ? 'Try a different search term' : 'No tickets have been sold yet'}
                        </p>
                    </div>
                )}
            </motion.div>
        </DashboardLayout>
    );
}
