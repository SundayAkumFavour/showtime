import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';

interface CountdownTimerProps {
  targetDate: Date;
  onComplete?: () => void;
  size?: 'sm' | 'md' | 'lg';
}

interface TimeLeft {
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
}

export function CountdownTimer({ targetDate, onComplete, size = 'md' }: CountdownTimerProps) {
  const [timeLeft, setTimeLeft] = useState<TimeLeft>({ days: 0, hours: 0, minutes: 0, seconds: 0 });
  const [isExpired, setIsExpired] = useState(false);

  useEffect(() => {
    const calculateTimeLeft = () => {
      const now = new Date().getTime();
      const target = new Date(targetDate).getTime();
      const difference = target - now;

      if (difference <= 0) {
        setIsExpired(true);
        onComplete?.();
        return { days: 0, hours: 0, minutes: 0, seconds: 0 };
      }

      return {
        days: Math.floor(difference / (1000 * 60 * 60 * 24)),
        hours: Math.floor((difference % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60)),
        minutes: Math.floor((difference % (1000 * 60 * 60)) / (1000 * 60)),
        seconds: Math.floor((difference % (1000 * 60)) / 1000),
      };
    };

    setTimeLeft(calculateTimeLeft());

    const timer = setInterval(() => {
      setTimeLeft(calculateTimeLeft());
    }, 1000);

    return () => clearInterval(timer);
  }, [targetDate, onComplete]);

  if (isExpired) {
    return (
      <div className="text-muted-foreground font-medium">
        Show has ended
      </div>
    );
  }

  const sizeClasses = {
    sm: 'text-lg px-2 py-1',
    md: 'text-2xl md:text-3xl px-3 py-2',
    lg: 'text-3xl md:text-5xl px-4 py-3',
  };

  const labelClasses = {
    sm: 'text-[10px]',
    md: 'text-xs',
    lg: 'text-sm',
  };

  const TimeBlock = ({ value, label }: { value: number; label: string }) => (
    <motion.div
      className="flex flex-col items-center"
      initial={{ scale: 0.9, opacity: 0 }}
      animate={{ scale: 1, opacity: 1 }}
      transition={{ duration: 0.3 }}
    >
      <motion.div
        key={value}
        initial={{ y: -10, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        className={`bg-secondary/80 backdrop-blur-sm rounded-lg font-bold tabular-nums ${sizeClasses[size]}`}
      >
        {value.toString().padStart(2, '0')}
      </motion.div>
      <span className={`text-muted-foreground mt-1 uppercase tracking-wider ${labelClasses[size]}`}>
        {label}
      </span>
    </motion.div>
  );

  return (
    <div className="flex items-center gap-2 md:gap-3">
      <TimeBlock value={timeLeft.days} label="Days" />
      <span className={`text-primary font-bold ${size === 'lg' ? 'text-3xl' : 'text-xl'}`}>:</span>
      <TimeBlock value={timeLeft.hours} label="Hrs" />
      <span className={`text-primary font-bold ${size === 'lg' ? 'text-3xl' : 'text-xl'}`}>:</span>
      <TimeBlock value={timeLeft.minutes} label="Min" />
      <span className={`text-primary font-bold ${size === 'lg' ? 'text-3xl' : 'text-xl'}`}>:</span>
      <TimeBlock value={timeLeft.seconds} label="Sec" />
    </div>
  );
}
