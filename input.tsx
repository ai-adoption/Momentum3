import React from 'react'
export const Input = React.forwardRef<HTMLInputElement, React.InputHTMLAttributes<HTMLInputElement>>(({ className='', ...props }, ref) => (
  <input ref={ref} className={`w-full h-10 rounded-xl border px-3 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-slate-300 ${className}`} {...props} />
))
