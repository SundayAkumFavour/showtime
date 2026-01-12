import { motion } from 'framer-motion';
import { Calendar, MapPin, Clock } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { CountdownTimer } from '@/components/CountdownTimer';
import { Link } from 'react-router-dom';
import { format, isPast } from 'date-fns';

interface Show {
  id: string;
  title: string;
  description: string | null;
  location: string;
  venue: string | null;
  image_url: string | null;
  show_date: string;
}

interface ShowCardProps {
  show: Show;
  index?: number;
}

export function ShowCard({ show, index = 0 }: ShowCardProps) {
  const showDate = new Date(show.show_date);
  const hasPassed = isPast(showDate);

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, delay: index * 0.1 }}
      className="group relative overflow-hidden rounded-2xl bg-gradient-card border border-border/50 shadow-card hover:shadow-elevated transition-all duration-500"
    >
      {/* Image */}
      <div className="relative h-48 md:h-56 overflow-hidden">
        <img
          src={show.image_url || 'https://images.unsplash.com/photo-1470229722913-7c0e2dbbafd3?w=800'}
          alt={show.title}
          className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-110"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-card via-card/50 to-transparent" />
        
        {/* Status Badge */}
        {hasPassed ? (
          <div className="absolute top-4 right-4 bg-muted/90 backdrop-blur-sm px-3 py-1 rounded-full text-sm font-medium text-muted-foreground">
            Show Passed
          </div>
        ) : (
          <div className="absolute top-4 right-4 bg-primary/90 backdrop-blur-sm px-3 py-1 rounded-full text-sm font-medium text-primary-foreground animate-pulse-glow">
            Live Soon
          </div>
        )}
      </div>

      {/* Content */}
      <div className="p-5 space-y-4">
        <h3 className="text-xl font-bold text-foreground group-hover:text-primary transition-colors line-clamp-2">
          {show.title}
        </h3>

        <div className="space-y-2">
          <div className="flex items-center gap-2 text-muted-foreground text-sm">
            <Calendar className="w-4 h-4 text-primary" />
            <span>{format(showDate, 'EEE, MMM d, yyyy')}</span>
          </div>
          <div className="flex items-center gap-2 text-muted-foreground text-sm">
            <Clock className="w-4 h-4 text-primary" />
            <span>{format(showDate, 'h:mm a')}</span>
          </div>
          <div className="flex items-center gap-2 text-muted-foreground text-sm">
            <MapPin className="w-4 h-4 text-primary" />
            <span className="line-clamp-1">{show.venue || show.location}</span>
          </div>
        </div>

        {/* Countdown */}
        {!hasPassed && (
          <div className="pt-2">
            <p className="text-xs text-muted-foreground mb-2 uppercase tracking-wider">Starts in</p>
            <CountdownTimer targetDate={showDate} size="sm" />
          </div>
        )}

        {/* CTA */}
        <div className="pt-2">
          {hasPassed ? (
            <Button variant="secondary" className="w-full" disabled>
              Currently Unavailable
            </Button>
          ) : (
            <Button variant="hero" className="w-full" asChild>
              <Link to={`/shows/${show.id}`}>Buy Tickets</Link>
            </Button>
          )}
        </div>
      </div>
    </motion.div>
  );
}
