import { FC, ButtonHTMLAttributes, ReactNode } from 'react';

export type ButtonVariant = 'primary' | 'secondary' | 'danger' | 'outline';
export type ButtonSize = 'sm' | 'md' | 'lg';

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  isLoading?: boolean;
  fullWidth?: boolean;
  children: ReactNode;
}

const Button: FC<ButtonProps> = ({
  variant = 'primary',
  size = 'md',
  isLoading = false,
  fullWidth = false,
  disabled,
  children,
  className = '',
  ...props
}) => {
  const getVariantStyles = () => {
    const baseStyles = 'font-medium transition-colors';
    
    if (disabled || isLoading) {
      switch (variant) {
        case 'primary':
          return `${baseStyles} bg-blue-400 text-white cursor-not-allowed`;
        case 'secondary':
          return `${baseStyles} bg-gray-400 text-white cursor-not-allowed`;
        case 'danger':
          return `${baseStyles} bg-red-400 text-white cursor-not-allowed`;
        case 'outline':
          return `${baseStyles} border-2 border-gray-300 text-gray-400 cursor-not-allowed`;
        default:
          return `${baseStyles} bg-blue-400 text-white cursor-not-allowed`;
      }
    }

    switch (variant) {
      case 'primary':
        return `${baseStyles} bg-blue-600 hover:bg-blue-700 text-white`;
      case 'secondary':
        return `${baseStyles} bg-gray-600 hover:bg-gray-700 text-white`;
      case 'danger':
        return `${baseStyles} bg-red-600 hover:bg-red-700 text-white`;
      case 'outline':
        return `${baseStyles} border-2 border-blue-600 text-blue-600 hover:bg-blue-50`;
      default:
        return `${baseStyles} bg-blue-600 hover:bg-blue-700 text-white`;
    }
  };

  const getSizeStyles = () => {
    switch (size) {
      case 'sm':
        return 'px-3 py-1.5 text-sm';
      case 'md':
        return 'px-4 py-2 text-base';
      case 'lg':
        return 'px-6 py-3 text-lg';
      default:
        return 'px-4 py-2 text-base';
    }
  };

  const widthStyles = fullWidth ? 'w-full' : '';

  return (
    <button
      type="button"
      disabled={disabled || isLoading}
      className={`
        ${getVariantStyles()}
        ${getSizeStyles()}
        ${widthStyles}
        rounded-md
        flex items-center justify-center gap-2
        focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500
        ${className}
      `}
      {...props}
    >
      {isLoading && (
        <svg
          className="animate-spin h-4 w-4"
          xmlns="http://www.w3.org/2000/svg"
          fill="none"
          viewBox="0 0 24 24"
        >
          <circle
            className="opacity-25"
            cx="12"
            cy="12"
            r="10"
            stroke="currentColor"
            strokeWidth="4"
          ></circle>
          <path
            className="opacity-75"
            fill="currentColor"
            d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
          ></path>
        </svg>
      )}
      {children}
    </button>
  );
};

export default Button;
