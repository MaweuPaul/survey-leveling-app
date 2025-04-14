import React from 'react';
import { cn } from '@/lib/utils';

const BorderedInput = React.forwardRef(({ className, ...props }, ref) => {
  return (
    <input
      ref={ref}
      className={cn(
        'w-full h-9 rounded-md bg-white px-3 py-1 text-sm',
        'border border-gray-300',
        'placeholder:text-gray-500',
        'disabled:cursor-not-allowed disabled:opacity-50',
        'focus:outline-none focus:ring-1 focus:ring-yellow-200 focus:border-yellow-500',
        className
      )}
      {...props}
    />
  );
});

BorderedInput.displayName = 'BorderedInput';

export default BorderedInput;
