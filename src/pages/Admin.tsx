import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import {
  Plus,
  Edit2,
  Trash2,
  Ticket,
  DollarSign,
  TrendingUp,
  Calendar,
  Loader2,
  ImageIcon,
} from 'lucide-react';
import { format, isPast } from 'date-fns';
import { DashboardLayout } from '@/components/DashboardLayout';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { ImageUpload } from '@/components/ImageUpload';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { useToast } from '@/hooks/use-toast';
import type { Show, TicketTierData, TicketTier } from '@/types/database';

interface ShowWithStats extends Show {
  ticket_tiers: TicketTierData[];
  totalSold: number;
  totalRevenue: number;
}

const defaultTiers: { tier: TicketTier; price: number; quantity: number }[] = [
  { tier: 'regular', price: 5000, quantity: 100 },
  { tier: 'golden', price: 15000, quantity: 50 },
  { tier: 'platinum', price: 30000, quantity: 25 },
  { tier: 'vip', price: 50000, quantity: 10 },
];

export default function Admin() {
  const { user, isAdmin, loading: authLoading } = useAuth();
  const navigate = useNavigate();
  const { toast } = useToast();

  const [shows, setShows] = useState<ShowWithStats[]>([]);
  const [loading, setLoading] = useState(true);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingShow, setEditingShow] = useState<Show | null>(null);
  const [saving, setSaving] = useState(false);

  // Form state
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    location: '',
    venue: '',
    image_url: '',
    show_date: '',
    show_time: '',
  });
  const [tierData, setTierData] = useState(defaultTiers);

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
      fetchShows();
    }
  }, [isAdmin]);

  const fetchShows = async () => {
    try {
      const { data: showsData, error: showsError } = await supabase
        .from('shows')
        .select('*, ticket_tiers(*)')
        .order('show_date', { ascending: false });

      if (showsError) throw showsError;

      // Get order stats
      const { data: ordersData } = await supabase
        .from('orders')
        .select('show_id, quantity, total_amount, payment_status')
        .eq('payment_status', 'completed');

      const showsWithStats = (showsData || []).map((show) => {
        const showOrders = (ordersData || []).filter((o) => o.show_id === show.id);
        return {
          ...show,
          totalSold: showOrders.reduce((sum, o) => sum + o.quantity, 0),
          totalRevenue: showOrders.reduce((sum, o) => sum + Number(o.total_amount), 0),
        };
      });

      setShows(showsWithStats);
    } catch (error) {
      console.error('Error fetching shows:', error);
    } finally {
      setLoading(false);
    }
  };

  const resetForm = () => {
    setFormData({
      title: '',
      description: '',
      location: '',
      venue: '',
      image_url: '',
      show_date: '',
      show_time: '',
    });
    setTierData(defaultTiers);
    setEditingShow(null);
  };

  const openEditDialog = (show: Show) => {
    const showDate = new Date(show.show_date);
    setEditingShow(show);
    setFormData({
      title: show.title,
      description: show.description || '',
      location: show.location,
      venue: show.venue || '',
      image_url: show.image_url || '',
      show_date: format(showDate, 'yyyy-MM-dd'),
      show_time: format(showDate, 'HH:mm'),
    });

    const existingTiers = (show as ShowWithStats).ticket_tiers;
    if (existingTiers?.length > 0) {
      setTierData(
        existingTiers.map((t) => ({
          tier: t.tier,
          price: t.price,
          quantity: t.total_quantity,
        }))
      );
    }

    setIsDialogOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);

    try {
      const showDateTime = new Date(`${formData.show_date}T${formData.show_time}`);

      const showPayload = {
        title: formData.title,
        description: formData.description || null,
        location: formData.location,
        venue: formData.venue || null,
        image_url: formData.image_url || null,
        show_date: showDateTime.toISOString(),
      };

      let showId: string;

      if (editingShow) {
        const { error } = await supabase
          .from('shows')
          .update(showPayload)
          .eq('id', editingShow.id);

        if (error) throw error;
        showId = editingShow.id;

        // Update ticket tiers
        for (const tier of tierData) {
          const { error: tierError } = await supabase
            .from('ticket_tiers')
            .upsert({
              show_id: showId,
              tier: tier.tier,
              price: tier.price,
              total_quantity: tier.quantity,
              available_quantity: tier.quantity,
            }, { onConflict: 'show_id,tier' });

          if (tierError) throw tierError;
        }

        toast({ title: 'Show updated successfully' });
      } else {
        const { data: newShow, error } = await supabase
          .from('shows')
          .insert(showPayload)
          .select()
          .single();

        if (error) throw error;
        showId = newShow.id;

        // Create ticket tiers
        const tiersPayload = tierData.map((tier) => ({
          show_id: showId,
          tier: tier.tier,
          price: tier.price,
          total_quantity: tier.quantity,
          available_quantity: tier.quantity,
        }));

        const { error: tiersError } = await supabase
          .from('ticket_tiers')
          .insert(tiersPayload);

        if (tiersError) throw tiersError;

        toast({ title: 'Show created successfully' });
      }

      setIsDialogOpen(false);
      resetForm();
      fetchShows();
    } catch (error) {
      console.error('Error saving show:', error);
      toast({
        title: 'Error',
        description: 'Failed to save show',
        variant: 'destructive',
      });
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (showId: string) => {
    if (!confirm('Are you sure you want to delete this show?')) return;

    try {
      const { error } = await supabase.from('shows').delete().eq('id', showId);
      if (error) throw error;

      toast({ title: 'Show deleted successfully' });
      fetchShows();
    } catch (error) {
      console.error('Error deleting show:', error);
      toast({
        title: 'Error',
        description: 'Failed to delete show',
        variant: 'destructive',
      });
    }
  };

  if (authLoading || loading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  // Stats
  const totalRevenue = shows.reduce((sum, s) => sum + s.totalRevenue, 0);
  const totalSold = shows.reduce((sum, s) => sum + s.totalSold, 0);
  const soldOutShows = shows.filter((s) =>
    s.ticket_tiers.every((t) => t.available_quantity === 0)
  ).length;
  const pastShows = shows.filter((s) => isPast(new Date(s.show_date))).length;

  return (
    <DashboardLayout>
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 mb-8"
      >
        <div>
          <h1 className="text-3xl font-bold text-foreground mb-2">Manage Shows</h1>
          <p className="text-muted-foreground">Create and manage event listings</p>
        </div>

        <Dialog open={isDialogOpen} onOpenChange={(open) => {
          setIsDialogOpen(open);
          if (!open) resetForm();
        }}>
          <DialogTrigger asChild>
            <Button variant="hero">
              <Plus className="w-5 h-5 mr-2" />
              Add New Show
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>
                {editingShow ? 'Edit Show' : 'Create New Show'}
              </DialogTitle>
            </DialogHeader>

            <form onSubmit={handleSubmit} className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="md:col-span-2 space-y-2">
                  <Label htmlFor="title">Show Title *</Label>
                  <Input
                    id="title"
                    value={formData.title}
                    onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                    required
                    placeholder="Amazing Concert 2024"
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="location">Location *</Label>
                  <Input
                    id="location"
                    value={formData.location}
                    onChange={(e) => setFormData({ ...formData, location: e.target.value })}
                    required
                    placeholder="Lagos, Nigeria"
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="venue">Venue</Label>
                  <Input
                    id="venue"
                    value={formData.venue}
                    onChange={(e) => setFormData({ ...formData, venue: e.target.value })}
                    placeholder="Eko Hotel Convention Center"
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="show_date">Date *</Label>
                  <Input
                    id="show_date"
                    type="date"
                    value={formData.show_date}
                    onChange={(e) => setFormData({ ...formData, show_date: e.target.value })}
                    required
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="show_time">Time *</Label>
                  <Input
                    id="show_time"
                    type="time"
                    value={formData.show_time}
                    onChange={(e) => setFormData({ ...formData, show_time: e.target.value })}
                    required
                  />
                </div>

                <div className="md:col-span-2 space-y-2">
                  <Label>Event Image</Label>
                  <ImageUpload
                    value={formData.image_url}
                    onChange={(url) => setFormData({ ...formData, image_url: url })}
                  />
                </div>

                <div className="md:col-span-2 space-y-2">
                  <Label htmlFor="description">Description</Label>
                  <Textarea
                    id="description"
                    value={formData.description}
                    onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                    rows={3}
                    placeholder="Describe the event..."
                  />
                </div>
              </div>

              {/* Ticket Tiers */}
              <div>
                <Label className="text-base font-semibold mb-3 block">Ticket Tiers</Label>
                <div className="space-y-3">
                  {tierData.map((tier, index) => (
                    <div key={tier.tier} className="grid grid-cols-3 gap-3 items-center">
                      <div className="capitalize font-medium text-foreground">
                        {tier.tier}
                      </div>
                      <div>
                        <Input
                          type="number"
                          value={tier.price}
                          onChange={(e) => {
                            const newTiers = [...tierData];
                            newTiers[index].price = Number(e.target.value);
                            setTierData(newTiers);
                          }}
                          placeholder="Price (₦)"
                        />
                      </div>
                      <div>
                        <Input
                          type="number"
                          value={tier.quantity}
                          onChange={(e) => {
                            const newTiers = [...tierData];
                            newTiers[index].quantity = Number(e.target.value);
                            setTierData(newTiers);
                          }}
                          placeholder="Quantity"
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="flex justify-end gap-3 pt-4">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setIsDialogOpen(false)}
                >
                  Cancel
                </Button>
                <Button type="submit" variant="hero" disabled={saving}>
                  {saving ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      Saving...
                    </>
                  ) : editingShow ? (
                    'Update Show'
                  ) : (
                    'Create Show'
                  )}
                </Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>
      </motion.div>

      {/* Stats */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.1 }}
        className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-8"
      >
        <div className="glass rounded-2xl p-6">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-xl bg-primary/20 flex items-center justify-center">
              <DollarSign className="w-6 h-6 text-primary" />
            </div>
            <div>
              <p className="text-2xl font-bold text-foreground">₦{totalRevenue.toLocaleString()}</p>
              <p className="text-sm text-muted-foreground">Total Revenue</p>
            </div>
          </div>
        </div>

        <div className="glass rounded-2xl p-6">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-xl bg-success/20 flex items-center justify-center">
              <Ticket className="w-6 h-6 text-success" />
            </div>
            <div>
              <p className="text-2xl font-bold text-foreground">{totalSold}</p>
              <p className="text-sm text-muted-foreground">Tickets Sold</p>
            </div>
          </div>
        </div>

        <div className="glass rounded-2xl p-6">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-xl bg-gold/20 flex items-center justify-center">
              <TrendingUp className="w-6 h-6 text-gold" />
            </div>
            <div>
              <p className="text-2xl font-bold text-foreground">{soldOutShows}</p>
              <p className="text-sm text-muted-foreground">Sold Out Shows</p>
            </div>
          </div>
        </div>

        <div className="glass rounded-2xl p-6">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-xl bg-muted flex items-center justify-center">
              <Calendar className="w-6 h-6 text-muted-foreground" />
            </div>
            <div>
              <p className="text-2xl font-bold text-foreground">{pastShows}</p>
              <p className="text-sm text-muted-foreground">Past Shows</p>
            </div>
          </div>
        </div>
      </motion.div>

      {/* Shows List */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.2 }}
      >
        <h2 className="text-xl font-bold text-foreground mb-4">All Shows</h2>

        {shows.length > 0 ? (
          <div className="space-y-4">
            {shows.map((show) => {
              const showDate = new Date(show.show_date);
              const hasPassed = isPast(showDate);
              const isSoldOut = show.ticket_tiers.every((t) => t.available_quantity === 0);

              return (
                <div
                  key={show.id}
                  className={`glass-strong rounded-2xl overflow-hidden ${hasPassed ? 'opacity-70' : ''}`}
                >
                  <div className="flex flex-col md:flex-row">
                    <div className="w-full md:w-48 h-32 md:h-auto bg-secondary flex items-center justify-center">
                      {show.image_url ? (
                        <img
                          src={show.image_url}
                          alt={show.title}
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <ImageIcon className="w-12 h-12 text-muted-foreground" />
                      )}
                    </div>

                    <div className="flex-1 p-5">
                      <div className="flex flex-wrap items-start justify-between gap-3 mb-3">
                        <div>
                          <h3 className="text-lg font-bold text-foreground mb-1">
                            {show.title}
                          </h3>
                          <div className="flex flex-wrap gap-2">
                            {hasPassed && (
                              <Badge variant="outline" className="text-muted-foreground">
                                Passed
                              </Badge>
                            )}
                            {isSoldOut && !hasPassed && (
                              <Badge className="bg-destructive/20 text-destructive">
                                Sold Out
                              </Badge>
                            )}
                          </div>
                        </div>

                        <div className="flex gap-2">
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => openEditDialog(show)}
                          >
                            <Edit2 className="w-4 h-4" />
                          </Button>
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => handleDelete(show.id)}
                            className="text-destructive hover:bg-destructive hover:text-destructive-foreground"
                          >
                            <Trash2 className="w-4 h-4" />
                          </Button>
                        </div>
                      </div>

                      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                        <div>
                          <p className="text-muted-foreground">Date</p>
                          <p className="font-medium text-foreground">
                            {format(showDate, 'MMM d, yyyy')}
                          </p>
                        </div>
                        <div>
                          <p className="text-muted-foreground">Location</p>
                          <p className="font-medium text-foreground">{show.location}</p>
                        </div>
                        <div>
                          <p className="text-muted-foreground">Sold</p>
                          <p className="font-medium text-foreground">{show.totalSold} tickets</p>
                        </div>
                        <div>
                          <p className="text-muted-foreground">Revenue</p>
                          <p className="font-medium text-primary">
                            ₦{show.totalRevenue.toLocaleString()}
                          </p>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="text-center py-16 glass rounded-2xl">
            <Calendar className="w-16 h-16 text-muted-foreground mx-auto mb-4" />
            <h3 className="text-xl font-semibold text-foreground mb-2">No shows yet</h3>
            <p className="text-muted-foreground mb-6">Create your first show to get started</p>
            <Button variant="hero" onClick={() => setIsDialogOpen(true)}>
              <Plus className="w-5 h-5 mr-2" />
              Add New Show
            </Button>
          </div>
        )}
      </motion.div>
    </DashboardLayout>
  );
}
