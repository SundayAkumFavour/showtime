import { motion } from 'framer-motion';
import { Minus, Plus, Ticket, Crown, Diamond, Star } from 'lucide-react';
import { Button } from '@/components/ui/button';

interface TicketTier {
  id: string;
  tier: 'regular' | 'golden' | 'platinum' | 'vip';
  price: number;
  total_quantity: number;
  available_quantity: number;
}

interface TicketTierCardProps {
  tier: TicketTier;
  quantity: number;
  onQuantityChange: (quantity: number) => void;
  disabled?: boolean;
}

const tierConfig = {
  regular: {
    label: 'Regular',
    icon: Ticket,
    bgClass: 'bg-secondary',
    borderClass: 'border-border',
    textClass: 'text-foreground',
    description: 'Standard entry with great views',
  },
  golden: {
    label: 'Golden',
    icon: Star,
    bgClass: 'bg-gradient-gold',
    borderClass: 'border-gold/50',
    textClass: 'text-background',
    description: 'Priority seating & exclusive merchandise',
  },
  platinum: {
    label: 'Platinum',
    icon: Diamond,
    bgClass: 'bg-platinum',
    borderClass: 'border-platinum/50',
    textClass: 'text-background',
    description: 'Premium experience with backstage access',
  },
  vip: {
    label: 'VIP',
    icon: Crown,
    bgClass: 'bg-vip',
    borderClass: 'border-vip/50',
    textClass: 'text-primary-foreground',
    description: 'Ultimate VIP experience with meet & greet',
  },
};

export function TicketTierCard({ tier, quantity, onQuantityChange, disabled }: TicketTierCardProps) {
  const config = tierConfig[tier.tier];
  const Icon = config.icon;
  const isSoldOut = tier.available_quantity === 0;
  const maxQuantity = Math.min(tier.available_quantity, 10);

  const handleIncrement = () => {
    if (quantity < maxQuantity) {
      onQuantityChange(quantity + 1);
    }
  };

  const handleDecrement = () => {
    if (quantity > 0) {
      onQuantityChange(quantity - 1);
    }
  };

  const formatPrice = (price: number) => {
    return new Intl.NumberFormat('en-NG', {
      style: 'currency',
      currency: 'NGN',
      minimumFractionDigits: 0,
    }).format(price);
  };

  return (
    <motion.div
      initial={{ opacity: 0, x: -20 }}
      animate={{ opacity: 1, x: 0 }}
      className={`relative overflow-hidden rounded-xl border-2 ${config.borderClass} ${
        isSoldOut ? 'opacity-60' : ''
      } transition-all duration-300 hover:shadow-lg`}
    >
      {/* Header */}
      <div className={`${config.bgClass} ${config.textClass} px-5 py-4`}>
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Icon className="w-6 h-6" />
            <div>
              <h4 className="text-lg font-bold">{config.label}</h4>
              <p className="text-sm opacity-80">{config.description}</p>
            </div>
          </div>
          <div className="text-right">
            <p className="text-2xl font-bold">{formatPrice(tier.price)}</p>
            <p className="text-xs opacity-80">per ticket</p>
          </div>
        </div>
      </div>

      {/* Body */}
      <div className="bg-card p-5">
        <div className="flex items-center justify-between">
          {/* Availability */}
          <div>
            {isSoldOut ? (
              <span className="text-destructive font-semibold">Sold Out</span>
            ) : (
              <span className="text-muted-foreground text-sm">
                <span className="text-foreground font-semibold">{tier.available_quantity}</span> tickets left
              </span>
            )}
          </div>

          {/* Quantity Selector */}
          {!isSoldOut && !disabled && (
            <div className="flex items-center gap-3">
              <Button
                variant="outline"
                size="icon"
                onClick={handleDecrement}
                disabled={quantity === 0}
                className="h-9 w-9"
              >
                <Minus className="w-4 h-4" />
              </Button>
              <span className="w-8 text-center font-bold text-lg">{quantity}</span>
              <Button
                variant="outline"
                size="icon"
                onClick={handleIncrement}
                disabled={quantity >= maxQuantity}
                className="h-9 w-9"
              >
                <Plus className="w-4 h-4" />
              </Button>
            </div>
          )}
        </div>

        {/* Subtotal */}
        {quantity > 0 && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            className="mt-4 pt-4 border-t border-border"
          >
            <div className="flex items-center justify-between">
              <span className="text-muted-foreground">Subtotal ({quantity} tickets)</span>
              <span className="text-lg font-bold text-primary">
                {formatPrice(tier.price * quantity)}
              </span>
            </div>
          </motion.div>
        )}
      </div>
    </motion.div>
  );
}
