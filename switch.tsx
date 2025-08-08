import React from 'react'
type Props = React.InputHTMLAttributes<HTMLInputElement>
export const Switch: React.FC<Props> = ({ className='', ...props }) => (
  <label className="inline-flex items-center cursor-pointer">
    <input type="checkbox" className="sr-only peer" {...props} />
    <div className="w-11 h-6 bg-slate-200 peer-focus:outline-none rounded-full peer peer-checked:bg-slate-900 relative after:content-[''] after:absolute after:top-0.5 after:left-0.5 after:bg-white after:h-5 after:w-5 after:rounded-full after:transition-all peer-checked:after:translate-x-5"></div>
  </label>
)
