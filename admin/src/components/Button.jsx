import { cn } from '@/lib/utils'

export default function Button({ children, onClick, variant = 'primary', size = 'md', className, type = 'button', disabled = false }) {
  const variants = {
    primary: 'bg-primary text-white hover:bg-primary-dark active:scale-[0.97]',
    secondary: 'bg-gray-100 text-gray-700 hover:bg-gray-200 active:scale-[0.97]',
    danger: 'bg-rose-500 text-white hover:bg-rose-600 active:scale-[0.97]',
    ghost: 'text-gray-600 hover:bg-gray-100 active:scale-[0.97]',
    outline: 'border border-gray-200 text-gray-700 hover:bg-gray-50 active:scale-[0.97]',
    success: 'bg-emerald-600 text-white hover:bg-emerald-700 active:scale-[0.97]',
    warning: 'bg-amber-500 text-white hover:bg-amber-600 active:scale-[0.97]',
  }
  const sizes = {
    sm: 'px-3 py-1.5 text-xs',
    md: 'px-4 py-2 text-sm',
    lg: 'px-5 py-2.5 text-sm',
    xl: 'px-6 py-3 text-base',
  }

  return (
    <button
      type={type}
      onClick={onClick}
      disabled={disabled}
      className={cn(
        'inline-flex items-center gap-2 font-medium rounded-xl transition-all cursor-pointer select-none',
        variants[variant],
        sizes[size],
        disabled && 'opacity-50 cursor-not-allowed',
        className
      )}
    >
      {children}
    </button>
  )
}
