-- Create storage bucket for show images
INSERT INTO storage.buckets (id, name, public)
VALUES ('show-images', 'show-images', true)
ON CONFLICT (id) DO NOTHING;

-- Allow anyone to view show images (public bucket)
CREATE POLICY "Anyone can view show images"
ON storage.objects FOR SELECT
USING (bucket_id = 'show-images');

-- Allow admins to upload show images
CREATE POLICY "Admins can upload show images"
ON storage.objects FOR INSERT
WITH CHECK (bucket_id = 'show-images' AND has_role(auth.uid(), 'admin'));

-- Allow admins to update show images
CREATE POLICY "Admins can update show images"
ON storage.objects FOR UPDATE
USING (bucket_id = 'show-images' AND has_role(auth.uid(), 'admin'));

-- Allow admins to delete show images
CREATE POLICY "Admins can delete show images"
ON storage.objects FOR DELETE
USING (bucket_id = 'show-images' AND has_role(auth.uid(), 'admin'));

-- Add policy for admins to view all profiles
CREATE POLICY "Admins can view all profiles"
ON public.profiles FOR SELECT
USING (has_role(auth.uid(), 'admin'));