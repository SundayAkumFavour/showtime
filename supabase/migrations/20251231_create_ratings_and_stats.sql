-- Create ratings table
CREATE TABLE public.ratings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  show_id UUID REFERENCES public.shows(id) ON DELETE CASCADE, -- Nullable: null means app rating
  rating INTEGER NOT NULL CHECK (rating >= 1 AND rating <= 5),
  comment TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE(user_id, show_id) -- User can only rate a show (or the app) once
);

-- Enable RLS
ALTER TABLE public.ratings ENABLE ROW LEVEL SECURITY;

-- Policies
CREATE POLICY "Public can view ratings" ON public.ratings
  FOR SELECT USING (true);

CREATE POLICY "Users can create ratings" ON public.ratings
  FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own ratings" ON public.ratings
  FOR UPDATE USING (auth.uid() = user_id);

CREATE POLICY "Users can delete own ratings" ON public.ratings
  FOR DELETE USING (auth.uid() = user_id);

-- Function to get landing page stats
CREATE OR REPLACE FUNCTION public.get_landing_stats()
RETURNS JSON
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  happy_guests INTEGER;
  events_hosted INTEGER;
  user_rating DECIMAL(3,1);
BEGIN
  -- Happy Guests: Sum of quantities from completed orders
  SELECT COALESCE(SUM(quantity), 0) INTO happy_guests
  FROM public.orders
  WHERE payment_status = 'completed';

  -- Events Hosted: Count of past shows
  SELECT COUNT(*) INTO events_hosted
  FROM public.shows
  WHERE show_date < now();

  -- User Rating: Average of app ratings (show_id is null)
  SELECT COALESCE(ROUND(AVG(rating), 1), 0) INTO user_rating
  FROM public.ratings
  WHERE show_id IS NULL;

  RETURN json_build_object(
    'happy_guests', happy_guests,
    'events_hosted', events_hosted,
    'user_rating', user_rating
  );
END;
$$;
