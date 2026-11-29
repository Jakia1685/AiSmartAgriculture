import { cn } from '@/lib/utils'

export default function Badge({ children, variant = 'default', className }) {
  const variants = {
    default: 'bg-primary/10 text-primary',
    success: 'bg-emerald-100 text-emerald-700',
    warning: 'bg-amber-100 text-amber-700',
    danger: 'bg-rose-100 text-rose-700',
    info: 'bg-sky-100 text-sky-700',
    muted: 'bg-gray-100 text-gray-600',
    critical: 'bg-red-200 text-red-800 font-semibold',
    premium: 'bg-violet-100 text-violet-700',
    enterprise: 'bg-indigo-100 text-indigo-700',
    standard: 'bg-gray-100 text-gray-700',
  }

  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-medium',
        variants[variant] || variants.default,
        className
      )}
    >
      {children}
    </span>
  )
}
