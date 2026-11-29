import { cn } from '@/lib/utils'

export default function Card({ children, className, title, action }) {
  return (
    <div className={cn('bg-white rounded-2xl border border-gray-100 shadow-sm', className)}>
      {(title || action) && (
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100">
          {title && <h2 className="font-semibold text-gray-800 text-base">{title}</h2>}
          {action}
        </div>
      )}
      {children}
    </div>
  )
}

export function CardBody({ children, className }) {
  return <div className={cn('p-6', className)}>{children}</div>
}
