import { forwardRef } from 'react';

const Input = forwardRef(({ label, error, icon: Icon, className = '', ...props }, ref) => {
  return (
    <div className="w-full">
      {label && (
        <label className="block text-sm font-medium text-text-primary mb-1.5">
          {label}
        </label>
      )}
      <div className="relative">
        {Icon && (
          <Icon size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-text-tertiary" />
        )}
        <input
          ref={ref}
          className={`
            w-full bg-bg-secondary border rounded-xl px-4 py-2.5 text-sm
            text-text-primary placeholder:text-text-tertiary
            transition-all duration-200
            focus:outline-none focus:ring-2 focus:ring-accent focus:border-accent
            focus:shadow-glow
            ${Icon ? 'pl-9' : ''}
            ${error ? 'border-error focus:ring-error' : 'border-border-primary'}
            ${className}
          `}
          {...props}
        />
      </div>
      {error && (
        <p className="mt-1.5 text-xs text-error">{error}</p>
      )}
    </div>
  );
});

Input.displayName = 'Input';
export default Input;