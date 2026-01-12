export type TicketTier = 'regular' | 'golden' | 'platinum' | 'vip';
export type PaymentStatus = 'pending' | 'completed' | 'failed' | 'refunded';
export type AppRole = 'admin' | 'user';

export interface Profile {
  id: string;
  email: string;
  full_name: string | null;
  phone: string | null;
  created_at: string;
  updated_at: string;
}

export interface Show {
  id: string;
  title: string;
  description: string | null;
  location: string;
  venue: string | null;
  image_url: string | null;
  show_date: string;
  created_at: string;
  updated_at: string;
}

export interface TicketTierData {
  id: string;
  show_id: string;
  tier: TicketTier;
  price: number;
  total_quantity: number;
  available_quantity: number;
  created_at: string;
  updated_at: string;
}

export interface Order {
  id: string;
  user_id: string;
  show_id: string;
  ticket_tier_id: string;
  tier: TicketTier;
  quantity: number;
  total_amount: number;
  payment_status: PaymentStatus;
  payment_reference: string | null;
  paystack_reference: string | null;
  created_at: string;
  updated_at: string;
}

export interface OrderWithShow extends Order {
  shows: Show;
}
