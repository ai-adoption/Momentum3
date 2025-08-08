import React from 'react'
export const Textarea = React.forwardRef<HTMLTextAreaElement, React.TextareaHTMLAttributes<HTMLTextAreaElement>>(({ className='', ...props }, ref) => (
  <textarea ref={ref} className={`w-full min-h-[90px] rounded-xl border px-3 py-2 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-slate-300 ${className}`} {...props} />
))
