import React from 'react';
import { cn } from '@/lib/utils';

const BorderedSelect = React.forwardRef(
  ({ className, children, onChange, value, ...props }, ref) => {
    // Enhanced onChange handler to ensure events propagate correctly
    const handleChange = (e) => {
      console.log('BorderedSelect change:', e.target.value); // Debug log
      if (onChange) {
        onChange(e);
      }
    };

    return (
      <div className="relative">
        <select
          ref={ref}
          className={cn(
            'h-10 w-full rounded-md bg-white px-3 py-1',
            'border border-gray-300',
            'appearance-none pl-3 pr-10',
            'focus:outline-none focus:ring-1 focus:ring-yellow-200 focus:border-yellow-500',
            'disabled:cursor-not-allowed disabled:opacity-50',
            className
          )}
          onChange={handleChange}
          value={value}
          {...props}
        >
          {children}
        </select>
        <div className="absolute inset-y-0 right-0 flex items-center px-2 pointer-events-none">
          <svg
            className="w-5 h-5 text-gray-500"
            viewBox="0 0 20 20"
            fill="none"
            stroke="currentColor"
          >
            <path
              d="M7 7l3-3 3 3m0 6l-3 3-3-3"
              strokeWidth="1.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </div>
      </div>
    );
  }
);

BorderedSelect.displayName = 'BorderedSelect';

export default BorderedSelect;
