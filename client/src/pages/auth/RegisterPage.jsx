import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { BookMarked, ArrowRight, ArrowLeft, Loader2, GraduationCap, Briefcase, Building2, Eye, EyeOff } from 'lucide-react'
import { useAuth } from '@/context/AuthContext'
import ThemeToggle from '@/components/layout/ThemeToggle'
import { cn } from '@/utils'

const schema = z.object({
  first_name: z.string().min(2, 'First name is required'),
  last_name: z.string().min(2, 'Last name is required'),
  email: z.string().email('Enter a valid email'),
  password: z.string().min(8, 'Password must be at least 8 characters'),
  password_confirm: z.string(),
  role: z.enum(['student', 'supervisor', 'company'], { required_error: 'Select a role' }),
  institution: z.string().optional(),
  department: z.string().optional(),
  matric_number: z.string().optional(),
  siwes_start_date: z.string().optional(),
  siwes_end_date: z.string().optional(),
  company_name: z.string().optional(),
  company_website: z.string().url('Enter a valid URL').optional().or(z.literal('')),
  company_size: z.string().optional(),
  industry: z.string().optional(),
}).refine(d => d.password === d.password_confirm, {
  message: 'Passwords do not match', path: ['password_confirm'],
})

const STEPS = ['Account', 'Role', 'Details']

export default function RegisterPage() {
  const { register: authRegister } = useAuth()
  const navigate = useNavigate()
  const [step, setStep] = useState(0)
  const [showPassword, setShowPassword] = useState(false)
  const [apiError, setApiError] = useState('')

  const { register, handleSubmit, watch, trigger, formState: { errors, isSubmitting } } = useForm({
    resolver: zodResolver(schema),
    defaultValues: { role: '' },
  })

  const role = watch('role')

  const nextStep = async () => {
    const fields = step === 0
      ? ['first_name', 'last_name', 'email', 'password', 'password_confirm']
      : step === 1 ? ['role'] : []
    const valid = await trigger(fields)
    if (valid) setStep(s => s + 1)
  }

  const onSubmit = async (data) => {
    setApiError('')
    try {
      const result = await authRegister(data)
      if (result.user.role === 'company') {
        navigate('/company')
      } else if (result.user.role === 'supervisor') {
        navigate('/supervisor')
      } else {
        navigate('/dashboard')
      }
    } catch (err) {
      setApiError(err.response?.data?.error?.message || 'Registration failed. Please try again.')
      setStep(0)
    }
  }

  return (
    <div className="min-h-screen bg-white dark:bg-[#0b0f19] flex flex-col">
      <div className="flex justify-between items-center px-6 py-4">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-xl bg-brand-600 flex items-center justify-center">
            <BookMarked size={16} className="text-white" />
          </div>
          <span className="font-display font-bold text-slate-900 dark:text-white">Silog</span>
        </div>
        <ThemeToggle compact />
      </div>

      <div className="flex-1 flex items-center justify-center px-6 py-8">
        <div className="w-full max-w-md animate-slide-up">
          {/* Step indicators */}
          <div className="flex items-center gap-2 mb-8">
            {STEPS.map((s, i) => (
              <div key={s} className="flex items-center gap-2 flex-1">
                <div className={cn(
                  'w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold shrink-0 transition-all',
                  i < step ? 'bg-brand-600 text-white'
                    : i === step ? 'bg-brand-100 dark:bg-brand-900/40 text-brand-700 dark:text-brand-400 ring-2 ring-brand-500'
                      : 'bg-slate-100 dark:bg-gray-800 text-slate-400'
                )}>
                  {i < step ? '✓' : i + 1}
                </div>
                <span className={cn('text-xs font-medium', i === step ? 'text-slate-900 dark:text-white' : 'text-slate-400')}>{s}</span>
                {i < STEPS.length - 1 && <div className="flex-1 h-px bg-slate-200 dark:bg-gray-700" />}
              </div>
            ))}
          </div>

          <h2 className="font-display text-2xl font-bold text-slate-900 dark:text-white mb-1">
            {step === 0 ? 'Create your account' : step === 1 ? 'Choose your role' : 'Your details'}
          </h2>
          <p className="text-sm text-slate-500 dark:text-slate-400 mb-6">
            {step === 0 ? 'Step 1 of 3 — basic info'
              : step === 1 ? 'Step 2 of 3 — how will you use Silog?'
                : 'Step 3 of 3 — almost done!'}
          </p>

          {apiError && (
            <div className="mb-5 px-4 py-3 rounded-xl bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 text-red-700 dark:text-red-400 text-sm">
              {apiError}
            </div>
          )}

          <form onSubmit={handleSubmit(onSubmit)} noValidate>
            {/* Step 0: Account */}
            {step === 0 && (
              <div className="space-y-4">
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="label">First name</label>
                    <input {...register('first_name')} className="input" placeholder="First name" />
                    {errors.first_name && <p className="mt-1 text-xs text-red-600">{errors.first_name.message}</p>}
                  </div>
                  <div>
                    <label className="label">Last name</label>
                    <input {...register('last_name')} className="input" placeholder="Last name" />
                    {errors.last_name && <p className="mt-1 text-xs text-red-600">{errors.last_name.message}</p>}
                  </div>
                </div>
                <div>
                  <label className="label">Email address</label>
                  <input {...register('email')} type="email" className="input" placeholder="your email" />
                  {errors.email && <p className="mt-1 text-xs text-red-600">{errors.email.message}</p>}
                </div>
                <div>
                  <label className="label">Password</label>
                  <div className="relative">
                    <input {...register('password')} type={showPassword ? 'text' : 'password'} className="input pr-11" placeholder="Min. 8 characters" />
                    <button type="button" onClick={() => setShowPassword(!showPassword)} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 transition-colors">
                      {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                    </button>
                  </div>
                  {errors.password && <p className="mt-1 text-xs text-red-600">{errors.password.message}</p>}
                </div>
                <div>
                  <label className="label">Confirm password</label>
                  <input {...register('password_confirm')} type="password" className="input" placeholder="Repeat password" />
                  {errors.password_confirm && <p className="mt-1 text-xs text-red-600">{errors.password_confirm.message}</p>}
                </div>
                <button type="button" onClick={nextStep} className="btn-primary btn-lg w-full mt-2">
                  Continue <ArrowRight size={16} />
                </button>
              </div>
            )}

            {/* Step 1: Role */}
            {step === 1 && (
              <div className="space-y-4">
                <input type="hidden" {...register('role')} />
                <div className="grid gap-3">
                  {[
                    { value: 'student', icon: GraduationCap, title: 'Student', desc: 'I\'m doing SIWES and want to log my industrial training activities.' },
                    { value: 'supervisor', icon: Briefcase, title: 'Supervisor', desc: 'I supervise students and need to monitor their progress.' },
                    { value: 'company', icon: Building2, title: 'Company', desc: 'I want to hire students for internships or entry-level positions.' },
                  ].map(({ value, icon: Icon, title, desc }) => (
                    <label
                      key={value}
                      className={cn(
                        'flex items-start gap-4 p-4 rounded-2xl border-2 cursor-pointer transition-all',
                        role === value
                          ? 'border-brand-500 bg-brand-50 dark:bg-brand-900/20'
                          : 'border-slate-200 dark:border-gray-700 hover:border-brand-300 dark:hover:border-brand-700'
                      )}
                    >
                      <input {...register('role')} type="radio" value={value} className="hidden" />
                      <div className={cn(
                        'w-10 h-10 rounded-xl flex items-center justify-center shrink-0',
                        role === value ? 'bg-brand-600 text-white' : 'bg-slate-100 dark:bg-gray-800 text-slate-500'
                      )}>
                        <Icon size={20} />
                      </div>
                      <div>
                        <p className="font-semibold text-slate-900 dark:text-white">{title}</p>
                        <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">{desc}</p>
                      </div>
                    </label>
                  ))}
                </div>
                {errors.role && <p className="text-xs text-red-600">{errors.role.message}</p>}
                <div className="flex gap-3">
                  <button type="button" onClick={() => setStep(0)} className="btn-secondary flex-1">
                    <ArrowLeft size={16} /> Back
                  </button>
                  <button type="button" onClick={nextStep} className="btn-primary flex-1">
                    Continue <ArrowRight size={16} />
                  </button>
                </div>
              </div>
            )}

            {/* Step 2: Details */}
            {step === 2 && (
              <div className="space-y-4">
                {role === 'company' ? (
                  <>
                    <div>
                      <label className="label">Company Name</label>
                      <input {...register('company_name')} className="input" placeholder="Your company name" />
                    </div>
                    <div>
                      <label className="label">Industry</label>
                      <input {...register('industry')} className="input" placeholder="Technology" />
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="label">Company Size</label>
                        <select {...register('company_size')} className="input">
                          <option value="">Select size...</option>
                          <option value="1-10">1-10 employees</option>
                          <option value="11-50">11-50 employees</option>
                          <option value="51-200">51-200 employees</option>
                          <option value="201-500">201-500 employees</option>
                          <option value="500+">500+ employees</option>
                        </select>
                      </div>
                      <div>
                        <label className="label">Website (Optional)</label>
                        <input {...register('company_website')} type="url" className="input" placeholder="https://acme.com" />
                        {errors.company_website && <p className="mt-1 text-xs text-red-600">{errors.company_website.message}</p>}
                      </div>
                    </div>
                  </>
                ) : (
                  <>
                    <div>
                      <label className="label">Institution</label>
                      <input {...register('institution')} className="input" placeholder="University of Lagos" />
                    </div>
                    <div>
                      <label className="label">Department</label>
                      <input {...register('department')} className="input" placeholder="Computer Science" />
                    </div>
                    {role === 'student' && (
                      <>
                        <div>
                          <label className="label">Matric number</label>
                          <input {...register('matric_number')} className="input" placeholder="e.g. 2020/12345" />
                        </div>
                        <div className="grid grid-cols-2 gap-3">
                          <div>
                            <label className="label">SIWES start date</label>
                            <input {...register('siwes_start_date')} type="date" className="input" />
                          </div>
                          <div>
                            <label className="label">SIWES end date</label>
                            <input {...register('siwes_end_date')} type="date" className="input" />
                          </div>
                        </div>
                      </>
                    )}
                  </>
                )}
                <div className="flex gap-3">
                  <button type="button" onClick={() => setStep(1)} className="btn-secondary flex-1">
                    <ArrowLeft size={16} /> Back
                  </button>
                  <button type="submit" disabled={isSubmitting} className="btn-primary flex-1">
                    {isSubmitting ? <Loader2 size={18} className="animate-spin" /> : 'Create account'}
                  </button>
                </div>
              </div>
            )}
          </form>

          <p className="mt-6 text-center text-sm text-slate-500 dark:text-slate-400">
            Already have an account?{' '}
            <Link to="/login" className="text-brand-600 dark:text-brand-400 font-medium hover:underline">Sign in</Link>
          </p>
        </div>
      </div>
    </div>
  )
}
