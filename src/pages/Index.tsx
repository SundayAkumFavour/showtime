import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { Ticket, Sparkles, TrendingUp, Star, Loader2, MessageSquare } from 'lucide-react';
import { Navbar } from '@/components/Navbar';
import { ShowCard } from '@/components/ShowCard';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { useToast } from "@/hooks/use-toast";
import type { Show } from '@/types/database';

export default function Index() {

  const [shows, setShows] = useState<Show[]>([]);
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState({
    happyGuests: '0+',
    eventsHosted: '0+',
    userRating: '0.0★'
  });

  const [isRateAppOpen, setIsRateAppOpen] = useState(false);
  const [appRating, setAppRating] = useState(5);
  const [appComment, setAppComment] = useState('');
  const [isSubmittingAppRating, setIsSubmittingAppRating] = useState(false);
  const { toast } = useToast();

  useEffect(() => {
    fetchShows();
    fetchStats();
  }, []);

  const fetchStats = async () => {
    try {
      const { data, error } = await supabase.rpc('get_landing_stats' as any);
      if (error) throw error;
      if (data) {
        setStats({
          happyGuests: `${(data as any).happy_guests}+`,
          eventsHosted: `${(data as any).events_hosted}+`,
          userRating: `${(data as any).user_rating}★`
        });
      }
    } catch (error) {
      console.error('Error fetching stats:', error);
    }
  };

  const fetchShows = async () => {
    try {
      const { data, error } = await supabase
        .from('shows')
        .select('*')
        .order('show_date', { ascending: true });

      if (error) throw error;
      setShows(data || []);
    } catch (error) {
      console.error('Error fetching shows:', error);
    } finally {
      setLoading(false);
    }
  };


  const submitAppRating = async () => {
    const { data: { user } } = await supabase.auth.getUser();

    if (!user) {
      toast({
        title: 'Sign in required',
        description: 'Please sign in to rate the app',
      });
      return;
    }

    setIsSubmittingAppRating(true);
    try {
      const { error } = await (supabase.from('ratings' as any) as any).insert({
        user_id: user.id,
        rating: appRating,
        comment: appComment,
        show_id: null // null for app rating
      });

      if (error) throw error;

      toast({
        title: 'Thank you!',
        description: 'Your rating has been submitted.',
      });
      setIsRateAppOpen(false);
      fetchStats(); // Refresh stats
    } catch (error: any) {
      console.error('Error submitting rating:', error);
      if (error.code === '23505') {
        toast({
          title: 'Already rated',
          description: 'You have already rated the app.',
          variant: 'destructive',
        });
      } else {
        toast({
          title: 'Error',
          description: 'Failed to submit rating',
          variant: 'destructive',
        });
      }
    } finally {
      setIsSubmittingAppRating(false);
    }
  };

  const upcomingShows = shows.filter(show => new Date(show.show_date) > new Date());
  const pastShows = shows.filter(show => new Date(show.show_date) <= new Date());

  return (
    <div className="min-h-screen bg-background">
      <Navbar />

      {/* Hero Section */}
      <section className="relative min-h-[80vh] flex items-center justify-center overflow-hidden pt-20">
        {/* Background */}
        <div className="absolute inset-0 bg-gradient-hero" />
        <div className="absolute inset-0 opacity-30">
          <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-primary/20 rounded-full blur-3xl animate-float" />
          <div className="absolute bottom-1/4 right-1/4 w-80 h-80 bg-coral-light/20 rounded-full blur-3xl animate-float" style={{ animationDelay: '2s' }} />
        </div>

        <div className="container relative z-10 px-4 py-20 text-center">
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8 }}
            className="max-w-4xl mx-auto"
          >
            <div className="inline-flex items-center gap-2 bg-secondary/50 backdrop-blur-sm border border-border/50 rounded-full px-4 py-2 mb-6">
              <Sparkles className="w-4 h-4 text-primary" />
              <span className="text-sm text-muted-foreground">Your gateway to unforgettable experiences</span>
            </div>

            <h1 className="text-4xl md:text-6xl lg:text-7xl font-bold text-foreground mb-6 leading-tight">
              Discover & Book
              <span className="block text-gradient">Amazing Events</span>
            </h1>

            <p className="text-lg md:text-xl text-muted-foreground mb-8 max-w-2xl mx-auto">
              From electrifying concerts to exclusive experiences. Secure your tickets to the hottest shows in town.
            </p>

            <div className="flex flex-wrap justify-center gap-4">
              <motion.a
                href="#shows"
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                className="inline-flex items-center gap-2 bg-gradient-to-r from-primary to-coral-light text-primary-foreground font-bold px-8 py-4 rounded-xl shadow-lg hover:shadow-xl transition-all"
              >
                <Ticket className="w-5 h-5" />
                Explore Events
              </motion.a>
            </div>
          </motion.div>

          {/* Stats */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 0.4 }}
            className="mt-16 grid grid-cols-3 gap-8 max-w-2xl mx-auto"
          >
            {[
              { value: stats.happyGuests, label: 'Happy Guests' },
              { value: stats.eventsHosted, label: 'Events Hosted' },
              { value: stats.userRating, label: 'User Rating' },
            ].map((stat, index) => (
              <div key={index} className="text-center">
                <p className="text-2xl md:text-3xl font-bold text-foreground">{stat.value}</p>
                <p className="text-sm text-muted-foreground">{stat.label}</p>
              </div>
            ))}
          </motion.div>
        </div>

        {/* Scroll indicator */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 1 }}
          className="absolute bottom-8 left-1/2 -translate-x-1/2"
        >
          <motion.div
            animate={{ y: [0, 8, 0] }}
            transition={{ duration: 1.5, repeat: Infinity }}
            className="w-6 h-10 border-2 border-muted-foreground/50 rounded-full flex justify-center pt-2"
          >
            <div className="w-1 h-2 bg-primary rounded-full" />
          </motion.div>
        </motion.div>
      </section>

      {/* Shows Section */}
      <section id="shows" className="py-20 bg-background">
        <div className="container px-4">
          {/* Upcoming Shows */}
          <div className="mb-16">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              className="flex items-center gap-3 mb-8"
            >
              <div className="w-10 h-10 rounded-xl bg-gradient-to-r from-primary to-coral-light flex items-center justify-center">
                <TrendingUp className="w-5 h-5 text-primary-foreground" />
              </div>
              <div>
                <h2 className="text-2xl md:text-3xl font-bold text-foreground">Upcoming Shows</h2>
                <p className="text-muted-foreground">Don't miss out on these amazing events</p>
              </div>
            </motion.div>

            {loading ? (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {[1, 2, 3].map((i) => (
                  <div key={i} className="rounded-2xl bg-card animate-pulse h-[420px]" />
                ))}
              </div>
            ) : upcomingShows.length > 0 ? (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {upcomingShows.map((show, index) => (
                  <ShowCard key={show.id} show={show} index={index} />
                ))}
              </div>
            ) : (
              <div className="text-center py-16 glass rounded-2xl">
                <Ticket className="w-16 h-16 text-muted-foreground mx-auto mb-4" />
                <h3 className="text-xl font-semibold text-foreground mb-2">No upcoming shows</h3>
                <p className="text-muted-foreground">Check back soon for new events!</p>
              </div>
            )}
          </div>

          {/* Past Shows */}
          {pastShows.length > 0 && (
            <div>
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                className="mb-8"
              >
                <h2 className="text-2xl md:text-3xl font-bold text-foreground mb-2">Past Shows</h2>
                <p className="text-muted-foreground">Events that have already happened</p>
              </motion.div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 opacity-60">
                {pastShows.map((show, index) => (
                  <ShowCard key={show.id} show={show} index={index} />
                ))}
              </div>
            </div>
          )}
        </div>
      </section>

      {/* Footer */}
      <footer className="py-12 border-t border-border bg-card/50">
        <div className="container px-4">
          <div className="flex flex-col md:flex-row items-center justify-between gap-4">

            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-lg bg-gradient-to-r from-primary to-coral-light flex items-center justify-center">
                <Ticket className="w-4 h-4 text-primary-foreground" />
              </div>
              <span className="font-bold text-foreground">EventPulse</span>
            </div>

            <div className="flex items-center gap-6">
              <Dialog open={isRateAppOpen} onOpenChange={setIsRateAppOpen}>
                <DialogTrigger asChild>
                  <Button variant="ghost" className="text-muted-foreground hover:text-primary">
                    Rate Us
                  </Button>
                </DialogTrigger>
                <DialogContent className="glass-strong border-border">
                  <DialogHeader>
                    <DialogTitle>Rate Your Experience</DialogTitle>
                  </DialogHeader>
                  <div className="py-4">
                    <div className="flex justify-center gap-2 mb-6">
                      {[1, 2, 3, 4, 5].map((star) => (
                        <button
                          key={star}
                          onClick={() => setAppRating(star)}
                          className="focus:outline-none transition-transform hover:scale-110"
                        >
                          <Star
                            className={`w-8 h-8 ${star <= appRating ? 'fill-primary text-primary' : 'text-muted-foreground'
                              }`}
                          />
                        </button>
                      ))}
                    </div>
                    <textarea
                      value={appComment}
                      onChange={(e) => setAppComment(e.target.value)}
                      placeholder="How has your experience been?"
                      className="w-full bg-background/50 border border-border rounded-lg p-3 text-sm min-h-[100px] mb-4 focus:ring-2 focus:ring-primary/50 outline-none"
                    />
                    <Button
                      onClick={submitAppRating}
                      disabled={isSubmittingAppRating}
                      className="w-full"
                    >
                      {isSubmittingAppRating ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : null}
                      Submit Rating
                    </Button>
                  </div>
                </DialogContent>
              </Dialog>
              <p className="text-sm text-muted-foreground">
                © 2024 EventPulse. All rights reserved.
              </p>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
