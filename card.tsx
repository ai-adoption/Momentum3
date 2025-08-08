import React from 'react'
export const Card: React.FC<React.HTMLAttributes<HTMLDivElement>> = ({ className='', ...props }) => <div className={`bg-white border rounded-2xl ${className}`} {...props} />
export const CardHeader: React.FC<React.HTMLAttributes<HTMLDivElement>> = ({ className='', ...props }) => <div className={`p-5 ${className}`} {...props} />
export const CardTitle: React.FC<React.HTMLAttributes<HTMLDivElement>> = ({ className='', ...props }) => <div className={`font-semibold ${className}`} {...props} />
export const CardDescription: React.FC<React.HTMLAttributes<HTMLDivElement>> = ({ className='', ...props }) => <div className={`text-slate-500 text-sm ${className}`} {...props} />
export const CardContent: React.FC<React.HTMLAttributes<HTMLDivElement>> = ({ className='', ...props }) => <div className={`p-5 pt-0 ${className}`} {...props} />
export const CardFooter: React.FC<React.HTMLAttributes<HTMLDivElement>> = ({ className='', ...props }) => <div className={`p-5 pt-0 ${className}`} {...props} />
