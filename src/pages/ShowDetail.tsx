import { useEffect, useState } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowLeft, Calendar, MapPin, Clock, Users, Loader2, ShoppingCart, Star, MessageSquare } from 'lucide-react';
import { format, isPast } from 'date-fns';
import { Button } from '@/components/ui/button';
import { Navbar } from '@/components/Navbar';
import { CountdownTimer } from '@/components/CountdownTimer';
import { TicketTierCard } from '@/components/TicketTierCard';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { useToast } from '@/hooks/use-toast';
import type { Show, TicketTierData } from '@/types/database';

export default function ShowDetail() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { toast } = useToast();

  const [show, setShow] = useState<Show | null>(null);
  const [tiers, setTiers] = useState<TicketTierData[]>([]);
  const [quantities, setQuantities] = useState<Record<string, number>>({});
  const [loading, setLoading] = useState(true);
  const [purchasing, setPurchasing] = useState(false);
  const [reviews, setReviews] = useState<any[]>([]);
  const [newRating, setNewRating] = useState(5);
  const [newComment, setNewComment] = useState('');
  const [submittingReview, setSubmittingReview] = useState(false);

  useEffect(() => {
    if (id) {
      fetchShowDetails();
      if (id) {
        fetchShowDetails();
        fetchReviews();
        subscribeToTierUpdates();
      }
    }
  }, [id]);

  const fetchShowDetails = async () => {
    try {
      const [showResult, tiersResult] = await Promise.all([
        supabase.from('shows').select('*').eq('id', id).single(),
        supabase.from('ticket_tiers').select('*').eq('show_id', id).order('price', { ascending: true }),
      ]);

      if (showResult.error) throw showResult.error;
      if (tiersResult.error) throw tiersResult.error;

      setShow(showResult.data);
      setTiers(tiersResult.data || []);
    } catch (error) {
      console.error('Error fetching show:', error);
      toast({
        title: 'Error',
        description: 'Failed to load show details',
        variant: 'destructive',
      });
    } finally {
      setLoading(false);
    }
  };

  const subscribeToTierUpdates = () => {
    const channel = supabase
      .channel('ticket-tiers-updates')
      .on(
        'postgres_changes',
        {
          event: 'UPDATE',
          schema: 'public',
          table: 'ticket_tiers',
          filter: `show_id=eq.${id}`,
        },
        (payload) => {
          setTiers((prev) =>
            prev.map((tier) =>
              tier.id === payload.new.id ? { ...tier, ...payload.new } : tier
            )
          );
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  };

  const handleQuantityChange = (tierId: string, quantity: number) => {
    setQuantities((prev) => ({
      ...prev,
      [tierId]: quantity,
    }));
  };

  const calculateTotal = () => {
    return tiers.reduce((total, tier) => {
      const qty = quantities[tier.id] || 0;
      return total + tier.price * qty;
    }, 0);
  };

  const getTotalTickets = () => {
    return Object.values(quantities).reduce((sum, qty) => sum + qty, 0);
  };

  const handlePurchase = async () => {
    if (!user) {
      toast({
        title: 'Sign in required',
        description: 'Please sign in to purchase tickets',
      });
      navigate('/auth');
      return;
    }

    const selectedTiers = tiers.filter((tier) => (quantities[tier.id] || 0) > 0);
    if (selectedTiers.length === 0) {
      toast({
        title: 'No tickets selected',
        description: 'Please select at least one ticket',
        variant: 'destructive',
      });
      return;
    }

    setPurchasing(true);

    try {
      // Create orders for each selected tier
      const orders = selectedTiers.map((tier) => ({
        user_id: user.id,
        show_id: show!.id,
        ticket_tier_id: tier.id,
        tier: tier.tier,
        quantity: quantities[tier.id],
        total_amount: tier.price * quantities[tier.id],
        payment_status: 'pending' as const,
      }));

      const { data: createdOrders, error } = await supabase
        .from('orders')
        .insert(orders)
        .select();

      if (error) throw error;

      // Navigate to checkout with order info
      navigate('/checkout', {
        state: {
          orders: createdOrders,
          show,
          total: calculateTotal()
        }
      });
    } catch (error) {
      console.error('Error creating order:', error);
      toast({
        title: 'Error',
        description: 'Failed to create order. Please try again.',
        variant: 'destructive',
      });
    } finally {
      setPurchasing(false);
    }
  };

  const fetchReviews = async () => {
    try {
      const { data, error } = await (supabase
        .from('ratings' as any) as any)
        .select('*, profiles(full_name)')
        .eq('show_id', id)
        .order('created_at', { ascending: false });

      if (error) throw error;
      setReviews(data || []);
    } catch (error) {
      console.error('Error fetching reviews:', error);
    }
  };

  const submitReview = async () => {
    if (!user) {
      toast({
        title: 'Sign in required',
        description: 'Please sign in to leave a review',
      });
      navigate('/auth');
      return;
    }

    setSubmittingReview(true);
    try {
      const { error } = await (supabase
        .from('ratings' as any) as any)
        .insert({
          user_id: user.id,
          show_id: id,
          rating: newRating,
          comment: newComment
        });

      if (error) {
        if (error.code === '23505') { // Unique violation
          toast({
            title: 'Already reviewed',
            description: 'You have already reviewed this show.',
            variant: 'destructive'
          });
        } else {
          throw error;
        }
      } else {
        toast({
          title: 'Success',
          description: 'Review submitted successfully!',
        });
        setNewComment('');
        setNewRating(5);
        fetchReviews();
      }
    } catch (error) {
      console.error('Error submitting review:', error);
      toast({
        title: 'Error',
        description: 'Failed to submit review',
        variant: 'destructive',
      });
    } finally {
      setSubmittingReview(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  if (!show) {
    return (
      <div className="min-h-screen bg-background">
        <Navbar />
        <div className="container px-4 pt-24 text-center">
          <h1 className="text-2xl font-bold text-foreground mb-4">Show not found</h1>
          <Button variant="outline" asChild>
            <Link to="/">Back to Events</Link>
          </Button>
        </div>
      </div>
    );
  }

  const showDate = new Date(show.show_date);
  const hasPassed = isPast(showDate);

  return (
    <div className="min-h-screen bg-background">
      <Navbar />

      {/* Hero Image */}
      <div className="relative h-[50vh] md:h-[60vh]">
        <img
          src={show.image_url || 'https://images.unsplash.com/photo-1470229722913-7c0e2dbbafd3?w=1200'}
          alt={show.title}
          className="w-full h-full object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-background via-background/60 to-transparent" />

        {/* Back Button */}
        <div className="absolute top-24 left-4 md:left-8">
          <Button variant="glass" size="sm" asChild>
            <Link to="/">
              <ArrowLeft className="w-4 h-4 mr-2" />
              Back
            </Link>
          </Button>
        </div>
      </div>

      <div className="container px-4 -mt-32 relative z-10 pb-32">
        <div className="grid lg:grid-cols-3 gap-8">
          {/* Show Info */}
          <div className="lg:col-span-2 space-y-6">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
            >
              {hasPassed ? (
                <span className="inline-block bg-muted text-muted-foreground px-3 py-1 rounded-full text-sm font-medium mb-4">
                  Show Passed
                </span>
              ) : (
                <span className="inline-block bg-primary/20 text-primary px-3 py-1 rounded-full text-sm font-medium mb-4">
                  Tickets Available
                </span>
              )}

              <h1 className="text-3xl md:text-5xl font-bold text-foreground mb-4">
                {show.title}
              </h1>

              <div className="flex flex-wrap gap-4 mb-6">
                <div className="flex items-center gap-2 text-muted-foreground">
                  <Calendar className="w-5 h-5 text-primary" />
                  <span>{format(showDate, 'EEEE, MMMM d, yyyy')}</span>
                </div>
                <div className="flex items-center gap-2 text-muted-foreground">
                  <Clock className="w-5 h-5 text-primary" />
                  <span>{format(showDate, 'h:mm a')}</span>
                </div>
                <div className="flex items-center gap-2 text-muted-foreground">
                  <MapPin className="w-5 h-5 text-primary" />
                  <span>{show.venue || show.location}</span>
                </div>
              </div>

              {!hasPassed && (
                <div className="glass-strong rounded-2xl p-6 mb-6">
                  <p className="text-sm text-muted-foreground mb-3 uppercase tracking-wider">Show starts in</p>
                  <CountdownTimer targetDate={showDate} size="lg" />
                </div>
              )}

              {show.description && (
                <div className="glass rounded-2xl p-6 mb-6">
                  <h3 className="text-lg font-semibold text-foreground mb-3">About this event</h3>
                  <p className="text-muted-foreground leading-relaxed">{show.description}</p>
                </div>
              )}

              {/* Reviews Section */}
              <div className="glass rounded-2xl p-6">
                <h3 className="text-lg font-semibold text-foreground mb-6 flex items-center gap-2">
                  <MessageSquare className="w-5 h-5 text-primary" />
                  Reviews ({reviews.length})
                </h3>

                {/* Review Form */}
                {user && !hasPassed && (
                  <div className="mb-8 p-4 bg-secondary/30 rounded-xl border border-border/50">
                    <h4 className="text-sm font-medium mb-3">Write a Review</h4>
                    <div className="flex gap-2 mb-4">
                      {[1, 2, 3, 4, 5].map((star) => (
                        <button
                          key={star}
                          onClick={() => setNewRating(star)}
                          className="focus:outline-none transition-transform hover:scale-110"
                        >
                          <Star
                            className={`w-6 h-6 ${star <= newRating ? 'fill-primary text-primary' : 'text-muted-foreground'
                              }`}
                          />
                        </button>
                      ))}
                    </div>
                    <textarea
                      value={newComment}
                      onChange={(e) => setNewComment(e.target.value)}
                      placeholder="Share your experience..."
                      className="w-full bg-background/50 border border-border rounded-lg p-3 text-sm min-h-[80px] mb-3 focus:ring-2 focus:ring-primary/50 outline-none"
                    />
                    <Button
                      onClick={submitReview}
                      disabled={submittingReview}
                      size="sm"
                    >
                      {submittingReview ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : null}
                      Post Review
                    </Button>
                  </div>
                )}

                {/* Reviews List */}
                <div className="space-y-4">
                  {reviews.length > 0 ? (
                    reviews.map((review) => (
                      <div key={review.id} className="pb-4 border-b border-border last:border-0 last:pb-0">
                        <div className="flex justify-between items-start mb-2">
                          <div>
                            <p className="font-medium text-foreground">{review.profiles?.full_name || 'Anonymous'}</p>
                            <div className="flex gap-1 mt-1">
                              {[...Array(5)].map((_, i) => (
                                <Star
                                  key={i}
                                  className={`w-3 h-3 ${i < review.rating ? 'fill-primary text-primary' : 'text-muted-foreground'
                                    }`}
                                />
                              ))}
                            </div>
                          </div>
                          <span className="text-xs text-muted-foreground">
                            {format(new Date(review.created_at), 'MMM d, yyyy')}
                          </span>
                        </div>
                        {review.comment && (
                          <p className="text-sm text-muted-foreground">{review.comment}</p>
                        )}
                      </div>
                    ))
                  ) : (
                    <p className="text-muted-foreground text-center py-4">No reviews yet. Be the first to share your thoughts!</p>
                  )}
                </div>
              </div>
            </motion.div>

            {/* Ticket Tiers */}
            {!hasPassed && (
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.2 }}
              >
                <h3 className="text-xl font-bold text-foreground mb-4 flex items-center gap-2">
                  <Users className="w-5 h-5 text-primary" />
                  Select Tickets
                </h3>

                <div className="space-y-4">
                  {tiers.map((tier) => (
                    <TicketTierCard
                      key={tier.id}
                      tier={tier}
                      quantity={quantities[tier.id] || 0}
                      onQuantityChange={(qty) => handleQuantityChange(tier.id, qty)}
                      disabled={hasPassed}
                    />
                  ))}
                </div>

                {tiers.length === 0 && (
                  <div className="glass rounded-2xl p-8 text-center">
                    <p className="text-muted-foreground">No tickets available for this show</p>
                  </div>
                )}
              </motion.div>
            )}
          </div>

          {/* Order Summary Sidebar */}
          {!hasPassed && tiers.length > 0 && (
            <div className="lg:col-span-1">
              <motion.div
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 0.3 }}
                className="sticky top-24"
              >
                <div className="glass-strong rounded-2xl p-6 space-y-4">
                  <h3 className="text-lg font-bold text-foreground">Order Summary</h3>

                  {getTotalTickets() > 0 ? (
                    <>
                      <div className="space-y-2 pb-4 border-b border-border">
                        {tiers
                          .filter((tier) => (quantities[tier.id] || 0) > 0)
                          .map((tier) => (
                            <div key={tier.id} className="flex justify-between text-sm">
                              <span className="text-muted-foreground capitalize">
                                {tier.tier} × {quantities[tier.id]}
                              </span>
                              <span className="text-foreground font-medium">
                                ₦{(tier.price * quantities[tier.id]).toLocaleString()}
                              </span>
                            </div>
                          ))}
                      </div>

                      <div className="flex justify-between items-center">
                        <span className="text-lg font-semibold text-foreground">Total</span>
                        <span className="text-2xl font-bold text-primary">
                          ₦{calculateTotal().toLocaleString()}
                        </span>
                      </div>

                      <Button
                        variant="hero"
                        size="xl"
                        className="w-full"
                        onClick={handlePurchase}
                        disabled={purchasing}
                      >
                        {purchasing ? (
                          <>
                            <Loader2 className="w-5 h-5 animate-spin" />
                            Processing...
                          </>
                        ) : (
                          <>
                            <ShoppingCart className="w-5 h-5" />
                            Proceed to Payment
                          </>
                        )}
                      </Button>

                      <p className="text-xs text-muted-foreground text-center">
                        Secure payment powered by Paystack
                      </p>
                    </>
                  ) : (
                    <p className="text-muted-foreground text-center py-4">
                      Select tickets to continue
                    </p>
                  )}
                </div>
              </motion.div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
