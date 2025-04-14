import React from 'react';
import { cn } from '@/lib/utils';

const BorderedButton = React.forwardRef(
  ({ className, children, ...props }, ref) => {
    return (
      <button
        ref={ref}
        className={cn(
          'h-10 w-full rounded-md bg-white px-3 py-1 text-left flex items-center justify-between',
          'border border-gray-300',
          'focus:outline-none focus:ring-1 focus:ring-yellow-200 focus:border-yellow-500',
          'hover:bg-gray-50',
          'disabled:cursor-not-allowed disabled:opacity-50',
          className
        )}
        {...props}
      >
        {children}
      </button>
    );
  }
);

BorderedButton.displayName = 'BorderedButton';

export default BorderedButton;
