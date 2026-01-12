import { useEffect, useState } from 'react';
import { useLocation, useNavigate, Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowLeft, CreditCard, Loader2, CheckCircle, AlertTriangle } from 'lucide-react';
import { format } from 'date-fns';
import { Button } from '@/components/ui/button';
import { Navbar } from '@/components/Navbar';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { useToast } from '@/hooks/use-toast';

export default function Checkout() {
  const location = useLocation();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { toast } = useToast();

  const { orders, show, total } = location.state || {};
  const [processing, setProcessing] = useState(false);
  const [paymentComplete, setPaymentComplete] = useState(false);

  useEffect(() => {
    if (!orders || !show || !user) {
      navigate('/');
    }
  }, [orders, show, user, navigate]);

  // Real Paystack flow: call a server-side function to initialize transaction, then redirect user
  const handlePayment = async () => {
    setProcessing(true);

    try {
      const projectId = import.meta.env.VITE_SUPABASE_PROJECT_ID;
      if (!projectId) throw new Error('Supabase project ID is not configured');

      const functionsBase = `https://${projectId}.functions.supabase.co`;

      const payload = {
        amount: Math.round(Number(total) * 100), // Paystack expects amount in kobo
        email: user.email,
        order_ids: orders.map((o: any) => o.id),
        callback_url: `${window.location.origin}/checkout/verify?order_ids=${orders.map((o: any) => o.id).join(',')}`,
      };

      try {
        const res = await fetch(`${functionsBase}/paystack-init`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        });

        const data = await res.json();
        if (!res.ok || !data.authorization_url) {
          throw new Error(data?.error?.message || 'Failed to initialize payment');
        }

        // Redirect user to Paystack payment page
        window.location.href = data.authorization_url;
      } catch (err) {
        console.warn('Payment init failed, falling back to demo mode:', err);
        toast({
          title: "Demo Payment",
          description: "Backend unreachable. Simulating successful payment for demo.",
        });

        // Simulate network delay then redirect
        setTimeout(() => {
          const orderIdsParam = orders.map((o: any) => o.id).join(',');
          navigate(`/checkout/verify?reference=DEMO_${Date.now()}&order_ids=${orderIdsParam}`);
        }, 1000);
      }
    } catch (error: any) {
      console.error('Payment error:', error);
      toast({
        title: 'Payment Failed',
        description: error?.message || 'There was an error processing your payment. Please try again.',
        variant: 'destructive',
      });
      setProcessing(false);
    }
  };

  if (!orders || !show) {
    return null;
  }

  if (paymentComplete) {
    return (
      <div className="min-h-screen bg-background">
        <Navbar />
        <div className="container px-4 pt-24 flex items-center justify-center min-h-[80vh]">
          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            className="text-center max-w-md"
          >
            <div className="w-20 h-20 rounded-full bg-success/20 flex items-center justify-center mx-auto mb-6">
              <CheckCircle className="w-10 h-10 text-success" />
            </div>
            <h1 className="text-3xl font-bold text-foreground mb-3">Payment Successful!</h1>
            <p className="text-muted-foreground mb-6">
              Your tickets for {show.title} have been confirmed. You'll receive a confirmation email shortly.
            </p>
            <Button variant="hero" asChild>
              <Link to="/dashboard">View My Tickets</Link>
            </Button>
          </motion.div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <Navbar />

      <main className="container px-4 pt-24 pb-16">
        <Button variant="ghost" className="mb-6" asChild>
          <Link to={`/shows/${show.id}`}>
            <ArrowLeft className="w-4 h-4 mr-2" />
            Back to Show
          </Link>
        </Button>

        <div className="max-w-2xl mx-auto">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
          >
            <h1 className="text-3xl font-bold text-foreground mb-2">Checkout</h1>
            <p className="text-muted-foreground mb-8">Complete your ticket purchase</p>

            {/* Order Summary */}
            <div className="glass-strong rounded-2xl p-6 mb-6">
              <h2 className="text-lg font-semibold text-foreground mb-4">Order Summary</h2>

              <div className="flex gap-4 mb-6">
                <div className="w-24 h-24 rounded-xl overflow-hidden">
                  <img
                    src={show.image_url || 'https://images.unsplash.com/photo-1470229722913-7c0e2dbbafd3?w=200'}
                    alt={show.title}
                    className="w-full h-full object-cover"
                  />
                </div>
                <div>
                  <h3 className="font-bold text-foreground">{show.title}</h3>
                  <p className="text-sm text-muted-foreground">
                    {format(new Date(show.show_date), 'EEE, MMM d, yyyy • h:mm a')}
                  </p>
                  <p className="text-sm text-muted-foreground">{show.venue || show.location}</p>
                </div>
              </div>

              <div className="space-y-3 border-t border-border pt-4">
                {orders.map((order: any) => (
                  <div key={order.id} className="flex justify-between text-sm">
                    <span className="text-muted-foreground capitalize">
                      {order.tier} × {order.quantity}
                    </span>
                    <span className="font-medium text-foreground">
                      ₦{Number(order.total_amount).toLocaleString()}
                    </span>
                  </div>
                ))}
              </div>

              <div className="border-t border-border mt-4 pt-4 flex justify-between items-center">
                <span className="text-lg font-semibold text-foreground">Total</span>
                <span className="text-2xl font-bold text-primary">₦{total.toLocaleString()}</span>
              </div>
            </div>

            {/* Payment Method */}
            <div className="glass-strong rounded-2xl p-6 mb-6">
              <h2 className="text-lg font-semibold text-foreground mb-4">Payment Method</h2>

              <div className="flex items-center gap-4 p-4 border border-primary rounded-xl bg-primary/5">
                <div className="w-12 h-12 rounded-lg bg-primary/20 flex items-center justify-center">
                  <CreditCard className="w-6 h-6 text-primary" />
                </div>
                <div>
                  <p className="font-medium text-foreground">Paystack</p>
                  <p className="text-sm text-muted-foreground">
                    Pay securely with card, bank transfer, or USSD
                  </p>
                </div>
              </div>

              {/* Demo Notice */}
              <div className="mt-4 p-4 bg-warning/10 border border-warning/30 rounded-xl flex gap-3">
                <AlertTriangle className="w-5 h-5 text-warning flex-shrink-0 mt-0.5" />
                <div className="text-sm">
                  <p className="font-medium text-warning">Demo Mode</p>
                  <p className="text-muted-foreground">
                    This is a demo checkout. To enable real payments, add your Paystack API key.
                  </p>
                </div>
              </div>
            </div>

            {/* Pay Button */}
            <Button
              variant="hero"
              size="xl"
              className="w-full"
              onClick={handlePayment}
              disabled={processing}
            >
              {processing ? (
                <>
                  <Loader2 className="w-5 h-5 animate-spin" />
                  Processing Payment...
                </>
              ) : (
                <>
                  <CreditCard className="w-5 h-5" />
                  Pay ₦{total.toLocaleString()}
                </>
              )}
            </Button>

            <p className="text-xs text-muted-foreground text-center mt-4">
              By completing this purchase, you agree to our Terms of Service and Privacy Policy.
            </p>
          </motion.div>
        </div>
      </main>
    </div>
  );
}
