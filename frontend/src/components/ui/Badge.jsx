const variants = {
    success: 'bg-success-soft text-success',
    warning: 'bg-warning-soft text-warning',
    error: 'bg-error-soft text-error',
    default: 'bg-accent-soft text-accent',
  };
  
  const Badge = ({ children, variant = 'default', dot = false, className = '' }) => {
    return (
      <span
        className={`
          inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full
          text-xs font-medium
          ${variants[variant]}
          ${className}
        `}
      >
        {dot && <span className="w-1.5 h-1.5 rounded-full bg-current" />}
        {children}
      </span>
    );
  };
  
  export default Badge;