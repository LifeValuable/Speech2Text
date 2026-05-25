import { motion } from 'motion/react';

const Card = ({ children, hover = true, className = '', ...props }) => {
  const Component = hover ? motion.div : 'div';
  const hoverProps = hover ? {
    whileHover: { y: -2, boxShadow: 'var(--shadow-md)' },
    transition: { duration: 0.2, ease: [0.16, 1, 0.3, 1] },
  } : {};

  return (
    <Component
      className={`
        bg-bg-secondary rounded-xl border border-border-secondary
        shadow-sm p-5
        transition-colors duration-200
        ${className}
      `}
      {...hoverProps}
      {...props}
    >
      {children}
    </Component>
  );
};

export default Card;