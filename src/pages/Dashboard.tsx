import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { Link, useNavigate } from 'react-router-dom';
import { Ticket, Calendar, MapPin, Clock, CheckCircle, XCircle, AlertCircle, Loader2, Trash2 } from 'lucide-react';
import { format, isPast, isFuture, differenceInDays } from 'date-fns';
import { DashboardLayout } from '@/components/DashboardLayout';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { useToast } from '@/hooks/use-toast';
import type { OrderWithShow } from '@/types/database';

export default function Dashboard() {
  const { user, loading: authLoading } = useAuth();
  const navigate = useNavigate();
  const { toast } = useToast();
  const [orders, setOrders] = useState<OrderWithShow[]>([]);
  const [loading, setLoading] = useState(true);
  const [orderToCancel, setOrderToCancel] = useState<string | null>(null);

  const confirmCancellation = async () => {
    if (!orderToCancel) return;

    try {
      // Try to delete first (requires RLS policy)
      const { data, error } = await supabase
        .from('orders')
        .delete()
        .eq('id', orderToCancel)
        .select();

      if (error) throw error;

      // If no rows returned, delete failed (likely RLS), so fallback to update status
      if (!data || data.length === 0) {
        const { error: updateError } = await supabase
          .from('orders')
          .update({ payment_status: 'failed' })
          .eq('id', orderToCancel);

        if (updateError) throw updateError;

        // Update local state by marking as failed
        setOrders(orders.map(o =>
          o.id === orderToCancel ? { ...o, payment_status: 'failed' } : o
        ));

        toast({
          title: "Order Cancelled",
          description: "The order has been marked as cancelled.",
        });
      } else {
        // Successfully deleted
        setOrders(orders.filter(o => o.id !== orderToCancel));
        toast({
          title: "Order Removed",
          description: "The pending order has been deleted.",
        });
      }
    } catch (error) {
      console.error('Error cancelling order:', error);
      toast({
        title: "Error",
        description: "Failed to cancel order. Please try again.",
        variant: "destructive",
      });
    } finally {
      setOrderToCancel(null);
    }
  };

  useEffect(() => {
    if (!authLoading && !user) {
      navigate('/auth');
    }
  }, [user, authLoading, navigate]);

  useEffect(() => {
    if (user) {
      fetchOrders();
    }
  }, [user]);

  const fetchOrders = async () => {
    try {
      const { data, error } = await supabase
        .from('orders')
        .select(`
          *,
          shows (*)
        `)
        .eq('user_id', user!.id)
        .neq('payment_status', 'failed') // Hide failed/cancelled orders
        .order('created_at', { ascending: false });

      if (error) throw error;
      setOrders(data || []);
    } catch (error) {
      console.error('Error fetching orders:', error);
    } finally {
      setLoading(false);
    }
  };

  if (authLoading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  const completedOrders = orders.filter((o) => o.payment_status === 'completed');
  const pendingOrders = orders.filter((o) => o.payment_status === 'pending');
  const upcomingEvents = completedOrders.filter((o) => isFuture(new Date(o.shows.show_date)));

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'completed':
        return (
          <Badge className="bg-success/20 text-success border-success/30">
            <CheckCircle className="w-3 h-3 mr-1" />
            Confirmed
          </Badge>
        );
      case 'pending':
        return (
          <Badge className="bg-warning/20 text-warning border-warning/30">
            <AlertCircle className="w-3 h-3 mr-1" />
            Pending
          </Badge>
        );
      case 'failed':
        return (
          <Badge className="bg-destructive/20 text-destructive border-destructive/30">
            <XCircle className="w-3 h-3 mr-1" />
            Failed
          </Badge>
        );
      default:
        return null;
    }
  };

  const getTierBadge = (tier: string) => {
    const classes: Record<string, string> = {
      regular: 'bg-secondary text-secondary-foreground',
      golden: 'bg-gold text-background',
      platinum: 'bg-platinum text-background',
      vip: 'bg-vip text-primary-foreground',
    };
    return (
      <Badge className={classes[tier] || classes.regular}>
        {tier.charAt(0).toUpperCase() + tier.slice(1)}
      </Badge>
    );
  };

  return (
    <DashboardLayout>
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="mb-8"
      >
        <h1 className="text-3xl font-bold text-foreground mb-2">My Tickets</h1>
        <p className="text-muted-foreground">Manage your event bookings and tickets</p>
      </motion.div>

      {/* Stats */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.1 }}
        className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8"
      >
        <div className="glass rounded-2xl p-6">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-xl bg-primary/20 flex items-center justify-center">
              <Ticket className="w-6 h-6 text-primary" />
            </div>
            <div>
              <p className="text-2xl font-bold text-foreground">{completedOrders.length}</p>
              <p className="text-sm text-muted-foreground">Total Tickets</p>
            </div>
          </div>
        </div>

        <div className="glass rounded-2xl p-6">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-xl bg-success/20 flex items-center justify-center">
              <Calendar className="w-6 h-6 text-success" />
            </div>
            <div>
              <p className="text-2xl font-bold text-foreground">{upcomingEvents.length}</p>
              <p className="text-sm text-muted-foreground">Upcoming Events</p>
            </div>
          </div>
        </div>

        <div className="glass rounded-2xl p-6">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-xl bg-warning/20 flex items-center justify-center">
              <AlertCircle className="w-6 h-6 text-warning" />
            </div>
            <div>
              <p className="text-2xl font-bold text-foreground">{pendingOrders.length}</p>
              <p className="text-sm text-muted-foreground">Pending Payment</p>
            </div>
          </div>
        </div>
      </motion.div>

      {/* Upcoming Reminders */}
      {upcomingEvents.length > 0 && (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="mb-8"
        >
          <h2 className="text-xl font-bold text-foreground mb-4">🔔 Upcoming Reminders</h2>
          <div className="space-y-3">
            {upcomingEvents.slice(0, 3).map((order) => {
              const daysUntil = differenceInDays(new Date(order.shows.show_date), new Date());
              return (
                <div
                  key={order.id}
                  className="glass rounded-xl p-4 flex items-center justify-between"
                >
                  <div className="flex items-center gap-4">
                    <div className="w-12 h-12 rounded-lg overflow-hidden">
                      <img
                        src={order.shows.image_url || 'https://images.unsplash.com/photo-1470229722913-7c0e2dbbafd3?w=100'}
                        alt={order.shows.title}
                        className="w-full h-full object-cover"
                      />
                    </div>
                    <div>
                      <h4 className="font-semibold text-foreground">{order.shows.title}</h4>
                      <p className="text-sm text-muted-foreground">
                        {format(new Date(order.shows.show_date), 'MMM d, h:mm a')}
                      </p>
                    </div>
                  </div>
                  <Badge variant="outline" className="text-primary border-primary">
                    {daysUntil === 0
                      ? 'Today!'
                      : daysUntil === 1
                        ? 'Tomorrow'
                        : `${daysUntil} days`}
                  </Badge>
                </div>
              );
            })}
          </div>
        </motion.div>
      )}

      {/* Orders List */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.3 }}
      >
        <h2 className="text-xl font-bold text-foreground mb-4">All Bookings</h2>

        {loading ? (
          <div className="flex justify-center py-12">
            <Loader2 className="w-8 h-8 animate-spin text-primary" />
          </div>
        ) : orders.length > 0 ? (
          <div className="space-y-4">
            {orders.map((order, index) => {
              const showDate = new Date(order.shows.show_date);
              const hasPassed = isPast(showDate);

              return (
                <motion.div
                  key={order.id}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: index * 0.05 }}
                  className={`glass-strong rounded-2xl overflow-hidden ${hasPassed ? 'opacity-70' : ''}`}
                >
                  <div className="flex flex-col md:flex-row">
                    {/* Image */}
                    <div className="w-full md:w-48 h-40 md:h-auto">
                      <img
                        src={order.shows.image_url || 'https://images.unsplash.com/photo-1470229722913-7c0e2dbbafd3?w=300'}
                        alt={order.shows.title}
                        className="w-full h-full object-cover"
                      />
                    </div>

                    {/* Content */}
                    <div className="flex-1 p-5">
                      <div className="flex flex-wrap items-start justify-between gap-3 mb-3">
                        <div>
                          <h3 className="text-lg font-bold text-foreground mb-1">
                            {order.shows.title}
                          </h3>
                          <div className="flex flex-wrap gap-2">
                            {getStatusBadge(order.payment_status)}
                            {getTierBadge(order.tier)}
                            {hasPassed && (
                              <Badge variant="outline" className="text-muted-foreground">
                                Event Passed
                              </Badge>
                            )}
                          </div>
                        </div>
                        <div className="text-right">
                          <p className="text-lg font-bold text-primary">
                            ₦{Number(order.total_amount).toLocaleString()}
                          </p>
                          <p className="text-xs text-muted-foreground">
                            {order.quantity} ticket{order.quantity > 1 ? 's' : ''}
                          </p>
                        </div>
                      </div>

                      <div className="flex flex-wrap gap-4 text-sm text-muted-foreground mb-4">
                        <div className="flex items-center gap-1">
                          <Calendar className="w-4 h-4 text-primary" />
                          <span>{format(showDate, 'EEE, MMM d, yyyy')}</span>
                        </div>
                        <div className="flex items-center gap-1">
                          <Clock className="w-4 h-4 text-primary" />
                          <span>{format(showDate, 'h:mm a')}</span>
                        </div>
                        <div className="flex items-center gap-1">
                          <MapPin className="w-4 h-4 text-primary" />
                          <span>{order.shows.venue || order.shows.location}</span>
                        </div>
                      </div>

                      <div className="flex items-center justify-between mt-4">
                        {order.payment_reference && (
                          <div className="flex items-center gap-2 text-sm">
                            <span className="text-muted-foreground">Reference:</span>
                            <code className="bg-secondary px-2 py-1 rounded text-foreground font-mono">
                              {order.payment_reference}
                            </code>
                          </div>
                        )}

                        {order.payment_status === 'pending' && (
                          <Button
                            variant="destructive"
                            size="sm"
                            className="ml-auto"
                            onClick={() => setOrderToCancel(order.id)}
                          >
                            <Trash2 className="w-4 h-4 mr-2" />
                            Cancel Order
                          </Button>
                        )}
                      </div>
                    </div>
                  </div>
                </motion.div>
              );
            })}
          </div>
        ) : (
          <div className="text-center py-16 glass rounded-2xl">
            <Ticket className="w-16 h-16 text-muted-foreground mx-auto mb-4" />
            <h3 className="text-xl font-semibold text-foreground mb-2">No tickets yet</h3>
            <p className="text-muted-foreground mb-6">
              Explore our events and book your first ticket!
            </p>
            <Button variant="hero" asChild>
              <Link to="/">Browse Events</Link>
            </Button>
          </div>
        )}
      </motion.div>

      <AlertDialog open={!!orderToCancel} onOpenChange={(open) => !open && setOrderToCancel(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Are you sure?</AlertDialogTitle>
            <AlertDialogDescription>
              This action cannot be undone. This will permanently remove your pending order.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={confirmCancellation} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">
              Yes, delete order
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </DashboardLayout >
  );
}
