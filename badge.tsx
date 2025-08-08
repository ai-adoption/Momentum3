import React from 'react'
export const Badge: React.FC<React.HTMLAttributes<HTMLDivElement> & { variant?: 'secondary' }> = ({ className='', variant, ...props }) => {
  const v = variant==='secondary' ? 'bg-slate-100 text-slate-700' : 'bg-slate-900 text-white'
  return <div className={`inline-flex items-center rounded-xl px-2.5 py-1 text-xs ${v} ${className}`} {...props} />
}
