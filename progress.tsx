import React from 'react'
export const Progress: React.FC<{ value: number }> = ({ value }) => (
  <div className="w-full h-2 bg-slate-200 rounded-full overflow-hidden">
    <div className="h-full bg-slate-900" style={{ width: `${Math.max(0, Math.min(100, value))}%` }} />
  </div>
)
