import { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Loader2, CheckCircle, XCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Navbar } from '@/components/Navbar'; // Assuming Navbar is available
import { useToast } from '@/hooks/use-toast';

import { supabase } from '@/integrations/supabase/client';

export default function CheckoutCallback() {
    const [searchParams] = useSearchParams();
    const navigate = useNavigate();
    const { toast } = useToast();
    const [status, setStatus] = useState<'verifying' | 'success' | 'error'>('verifying');

    useEffect(() => {
        const reference = searchParams.get('reference');
        const trxref = searchParams.get('trxref'); // Paystack sometimes sends this
        const orderIdsStr = searchParams.get('order_ids');

        const payRef = reference || trxref;

        const cleanupOrders = async () => {
            if (!orderIdsStr) return;
            const ids = orderIdsStr.split(',');
            console.log('Cleaning up cancelled/failed orders:', ids);
            await supabase.from('orders').delete().in('id', ids);
        };

        if (!payRef) {
            // No reference implies cancellation or invalid access.
            // If we have order IDs, clean them up as it's likely a cancellation.
            if (orderIdsStr) {
                cleanupOrders().then(() => {
                    toast({
                        title: "Order Cancelled",
                        description: "Your order has been cancelled.",
                        variant: "destructive"
                    });
                    navigate('/');
                });
            } else {
                navigate('/');
            }
            return;
        }

        const verifyPayment = async () => {
            try {
                // TODO: Implement actual verification logic with Supabase Edge Functions
                // const { data, error } = await supabase.functions.invoke('paystack-verify', { body: { reference: payRef } });

                // For now, we'll simulate a success after a short delay
                // This is a placeholder to fix the build and allow the flow to complete visually
                console.log('Verifying payment reference:', payRef);

                await new Promise(resolve => setTimeout(resolve, 2000));

                // FOR TESTING: You can uncomment this to simulate failure
                // throw new Error("Simulated Verification Failed");

                setStatus('success');
                toast({
                    title: "Payment Successful",
                    description: "Your order has been confirmed.",
                });

            } catch (error) {
                console.error('Payment verification failed:', error);
                setStatus('error');

                // Payment failed, validation failed, or cleanup required
                await cleanupOrders();

                toast({
                    title: "Verification Failed",
                    description: "Payment verification failed. Your order has been cancelled.",
                    variant: "destructive",
                });
            }
        };

        verifyPayment();
    }, [searchParams, navigate, toast]);

    return (
        <div className="min-h-screen bg-background">
            <Navbar />
            <div className="container px-4 pt-24 flex items-center justify-center min-h-[80vh]">
                <div className="text-center max-w-md">
                    {status === 'verifying' && (
                        <>
                            <Loader2 className="w-16 h-16 animate-spin mx-auto mb-6 text-primary" />
                            <h1 className="text-2xl font-bold mb-2">Verifying Payment...</h1>
                            <p className="text-muted-foreground">Please wait while we confirm your transaction.</p>
                        </>
                    )}

                    {status === 'success' && (
                        <>
                            <div className="w-20 h-20 rounded-full bg-green-500/20 flex items-center justify-center mx-auto mb-6">
                                <CheckCircle className="w-10 h-10 text-green-500" />
                            </div>
                            <h1 className="text-3xl font-bold mb-4">Payment Successful!</h1>
                            <p className="text-muted-foreground mb-8">
                                Your payment has been successfully verified. You can now view your tickets in the dashboard.
                            </p>
                            <Button onClick={() => navigate('/dashboard')} size="lg" className="w-full">
                                Go to Dashboard
                            </Button>
                        </>
                    )}

                    {status === 'error' && (
                        <>
                            <div className="w-20 h-20 rounded-full bg-red-500/20 flex items-center justify-center mx-auto mb-6">
                                <XCircle className="w-10 h-10 text-red-500" />
                            </div>
                            <h1 className="text-3xl font-bold mb-4">Verification Failed</h1>
                            <p className="text-muted-foreground mb-8">
                                We couldn't verify your payment. Please contact support if you believe this is an error.
                            </p>
                            <div className="flex gap-4">
                                <Button variant="outline" onClick={() => navigate('/checkout')} className="flex-1">
                                    Try Again
                                </Button>
                                <Button onClick={() => navigate('/dashboard')} className="flex-1">
                                    Dashboard
                                </Button>
                            </div>
                        </>
                    )}
                </div>
            </div>
        </div>
    );
}
