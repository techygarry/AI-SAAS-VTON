export const Badge = ({ children, variant = 'default', size = 'md' }) => {
  const variants = {
    default: 'badge bg-gray-100 text-gray-800',
    success: 'badge-success',
    warning: 'badge-warning',
    error: 'badge-error',
    info: 'badge-info',
    primary: 'badge-primary',
  };

  const sizes = {
    sm: 'text-xs px-1.5 py-0.5',
    md: 'text-xs px-2 py-0.5',
    lg: 'text-sm px-2.5 py-1',
  };

  return (
    <span className={`${variants[variant]} ${sizes[size]}`}>
      {children}
    </span>
  );
};

export default Badge;
