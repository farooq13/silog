import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { useMutation } from '@tanstack/react-query'
import { Check, Loader2, Lock } from 'lucide-react'
import { authApi } from '@/api/auth'
import { useAuth } from '@/context/AuthContext'
import LetterheadConfig from '@/components/supervisor/LetterheadConfig'
import toast from 'react-hot-toast'

export default function ProfilePage() {
  const { user, updateUser } = useAuth()
  const [saved, setSaved] = useState(false)
  const [pwError, setPwError] = useState('')
  const [pwSaved, setPwSaved] = useState(false)

  const { register, handleSubmit } = useForm({
    defaultValues: {
      first_name: user?.first_name || '',
      last_name: user?.last_name || '',
      institution: user?.institution || '',
      department: user?.department || '',
      bio: user?.bio || '',
    },
  })

  const { register: pwRegister, handleSubmit: pwSubmit, reset: pwReset, formState: { errors: pwErrors } } = useForm()

  const profileMutation = useMutation({
    mutationFn: (data) => authApi.updateMe(data),
    onSuccess: ({ data }) => {
      updateUser(data)
      setSaved(true)
      toast.success('Profile updated successfully!')
      setTimeout(() => setSaved(false), 2000)
    },
    onError: (err) => {
      toast.error('Failed to update profile.')
    }
  })

  const pwMutation = useMutation({
    mutationFn: (data) => authApi.changePassword(data),
    onSuccess: () => {
      pwReset()
      setPwSaved(true)
      toast.success('Password updated successfully!')
      setTimeout(() => setPwSaved(false), 2000)
    },
    onError: (err) => {
      const msg = err.response?.data?.error?.message || 'Password change failed.'
      setPwError(msg)
      toast.error(msg)
    },
  })

  return (
    <div className="max-w-xl mx-auto space-y-5 animate-fade-in">
      <h1 className="page-title">Profile</h1>

      {/* Profile info */}
      <div className="card p-6">
        <div className="flex items-center gap-4 mb-6 pb-6 border-b border-slate-100 dark:border-gray-800">
          <div className="w-16 h-16 rounded-2xl bg-brand-100 dark:bg-brand-900/40 flex items-center justify-center">
            <span className="text-brand-700 dark:text-brand-300 text-2xl font-bold">
              {user?.first_name?.[0]}{user?.last_name?.[0]}
            </span>
          </div>
          <div>
            <p className="font-bold text-slate-900 dark:text-white text-lg">{user?.full_name}</p>
            <p className="text-sm text-muted">{user?.email}</p>
            <span className="badge badge-green mt-1 capitalize">{user?.role}</span>
          </div>
        </div>

        <form onSubmit={handleSubmit(d => profileMutation.mutate(d))} className="space-y-4">
          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className="label">First name</label>
              <input {...register('first_name')} className="input" />
            </div>
            <div>
              <label className="label">Last name</label>
              <input {...register('last_name')} className="input" />
            </div>
          </div>
          <div>
            <label className="label">Institution</label>
            <input {...register('institution')} className="input" placeholder="Your university / organisation" />
          </div>
          <div>
            <label className="label">Department</label>
            <input {...register('department')} className="input" placeholder="Your department" />
          </div>
          <div>
            <label className="label">Bio</label>
            <textarea {...register('bio')} className="input resize-none" rows={3} placeholder="A short bio..." />
          </div>
          <button type="submit" disabled={profileMutation.isPending} className="btn-primary w-full">
            {profileMutation.isPending ? <Loader2 size={16} className="animate-spin" />
              : saved ? <><Check size={16} /> Saved!</>
                : 'Save changes'}
          </button>
        </form>
      </div>

      {/* Change password */}
      <div className="card p-6">
        <h3 className="section-title flex items-center gap-2 mb-5">
          <Lock size={16} /> Change Password
        </h3>
        {pwError && (
          <div className="mb-4 px-4 py-3 rounded-xl bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 text-red-700 dark:text-red-400 text-sm">
            {pwError}
          </div>
        )}
        <form onSubmit={pwSubmit(d => { setPwError(''); pwMutation.mutate(d) })} className="space-y-4">
          <div>
            <label className="label">Current password</label>
            <input {...pwRegister('current_password', { required: true })} type="password" className="input" />
          </div>
          <div>
            <label className="label">New password</label>
            <input {...pwRegister('new_password', { required: true, minLength: 8 })} type="password" className="input" />
          </div>
          <div>
            <label className="label">Confirm new password</label>
            <input {...pwRegister('new_password_confirm', { required: true })} type="password" className="input" />
          </div>
          <button type="submit" disabled={pwMutation.isPending} className="btn-secondary w-full">
            {pwMutation.isPending ? <Loader2 size={16} className="animate-spin" />
              : pwSaved ? <><Check size={16} /> Password updated!</>
                : 'Update password'}
          </button>
        </form>
      </div>

      {/* Supervisor Letterhead Config */}
      {user?.role === 'supervisor' && <LetterheadConfig />}
    </div>
  )
}
