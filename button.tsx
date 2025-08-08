import React from 'react'
export const Button: React.FC<React.ButtonHTMLAttributes<HTMLButtonElement> & { variant?: 'ghost'|'outline'|'secondary', size?: 'lg'| 'sm'| 'md' }> = ({ className='', variant, size, ...props }) => {
  const base = 'inline-flex items-center justify-center rounded-2xl px-4 py-2 text-sm font-medium shadow-sm transition active:translate-y-[1px]'
  const variants = variant==='outline' ? 'border bg-white hover:bg-slate-50' : variant==='ghost' ? 'bg-transparent hover:bg-slate-100' : variant==='secondary' ? 'bg-slate-100 hover:bg-slate-200' : 'bg-slate-900 text-white hover:bg-slate-800'
  const sizes = size==='lg' ? 'h-11 px-5' : size==='sm' ? 'h-8 px-3' : 'h-10'
  return <button className={`${base} ${variants} ${sizes} ${className}`} {...props} />
}
