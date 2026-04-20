import { type InputHTMLAttributes, forwardRef, type TextareaHTMLAttributes } from 'react'

interface InputProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'prefix'> {
  label?:   string
  error?:   string
  hint?:    string
  prefix?:  React.ReactNode
  suffix?:  React.ReactNode
}

export const Input = forwardRef<HTMLInputElement, InputProps>(({
  label,
  error,
  hint,
  prefix,
  suffix,
  className = '',
  id,
  ...props
}, ref) => {
  const inputId = id ?? label?.toLowerCase().replace(/\s+/g, '-')

  return (
    <div className="flex flex-col gap-1.5">
      {label && (
        <label
          htmlFor={inputId}
          className="text-sm font-medium font-body text-slate-700"
        >
          {label}
          {props.required && <span className="text-danger-500 ml-0.5">*</span>}
        </label>
      )}
      <div className={[
        'flex items-center gap-2',
        'h-12 px-3.5 rounded-2xl border bg-white',
        'transition-colors duration-150',
        error
          ? 'border-danger-400 ring-1 ring-danger-300'
          : 'border-slate-200 focus-within:border-primary-500 focus-within:ring-1 focus-within:ring-primary-300',
      ].join(' ')}>
        {prefix && <span className="text-slate-400 shrink-0">{prefix}</span>}
        <input
          ref={ref}
          id={inputId}
          className={[
            'flex-1 min-w-0 bg-transparent outline-none',
            'text-sm font-body text-slate-900 placeholder:text-slate-400',
            className,
          ].join(' ')}
          {...props}
        />
        {suffix && <span className="text-slate-400 shrink-0">{suffix}</span>}
      </div>
      {error && (
        <p className="text-xs text-danger-600 font-body">{error}</p>
      )}
      {hint && !error && (
        <p className="text-xs text-slate-400 font-body">{hint}</p>
      )}
    </div>
  )
})

Input.displayName = 'Input'

// ── Textarea variant ───────────────────────────────────────────────

interface TextareaProps extends TextareaHTMLAttributes<HTMLTextAreaElement> {
  label?: string
  error?: string
  hint?:  string
}

export const Textarea = forwardRef<HTMLTextAreaElement, TextareaProps>(({
  label,
  error,
  hint,
  className = '',
  id,
  ...props
}, ref) => {
  const inputId = id ?? label?.toLowerCase().replace(/\s+/g, '-')

  return (
    <div className="flex flex-col gap-1.5">
      {label && (
        <label htmlFor={inputId} className="text-sm font-medium font-body text-slate-700">
          {label}
        </label>
      )}
      <textarea
        ref={ref}
        id={inputId}
        className={[
          'w-full px-3.5 py-3 rounded-2xl border bg-white',
          'text-sm font-body text-slate-900 placeholder:text-slate-400',
          'outline-none transition-colors duration-150 resize-none',
          error
            ? 'border-danger-400 ring-1 ring-danger-300'
            : 'border-slate-200 focus:border-primary-500 focus:ring-1 focus:ring-primary-300',
          className,
        ].join(' ')}
        {...props}
      />
      {error && <p className="text-xs text-danger-600 font-body">{error}</p>}
      {hint && !error && <p className="text-xs text-slate-400 font-body">{hint}</p>}
    </div>
  )
})

Textarea.displayName = 'Textarea'

// ── Select variant ─────────────────────────────────────────────────

interface SelectProps extends InputHTMLAttributes<HTMLSelectElement> {
  label?:    string
  error?:    string
  children:  React.ReactNode
}

export const Select = forwardRef<HTMLSelectElement, SelectProps>(({
  label,
  error,
  children,
  className = '',
  id,
  ...props
}, ref) => {
  const inputId = id ?? label?.toLowerCase().replace(/\s+/g, '-')

  return (
    <div className="flex flex-col gap-1.5">
      {label && (
        <label htmlFor={inputId} className="text-sm font-medium font-body text-slate-700">
          {label}
          {props.required && <span className="text-danger-500 ml-0.5">*</span>}
        </label>
      )}
      <select
        ref={ref}
        id={inputId}
        className={[
          'h-12 px-3.5 rounded-2xl border bg-white',
          'text-sm font-body text-slate-900',
          'outline-none transition-colors duration-150',
          'appearance-none',
          error
            ? 'border-danger-400'
            : 'border-slate-200 focus:border-primary-500 focus:ring-1 focus:ring-primary-300',
          className,
        ].join(' ')}
        {...props}
      >
        {children}
      </select>
      {error && <p className="text-xs text-danger-600 font-body">{error}</p>}
    </div>
  )
})

Select.displayName = 'Select'
