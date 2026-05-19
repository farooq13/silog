import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import client from '@/api/client'
import { ArrowLeft, Loader2, Save, Send } from 'lucide-react'
import MessageModal from '@/components/shared/MessageModal'

export default function JobPostingPage() {
  const navigate = useNavigate()
  const { register, handleSubmit, formState: { isSubmitting } } = useForm()
  const [modal, setModal] = useState({ isOpen: false, type: '', title: '', message: '' })

  const onSubmit = async (data, status) => {
    try {
      const payload = { ...data, status }
      if (payload.tags_input) {
        payload.tags_input = payload.tags_input.split(',').map(t => t.trim()).filter(Boolean)
      } else {
        payload.tags_input = []
      }
      
      if (!payload.salary_min) payload.salary_min = null;
      if (!payload.salary_max) payload.salary_max = null;
      if (!payload.application_deadline) payload.application_deadline = null;
      
      await client.post('/jobs/listings/', payload)
      
      setModal({
        isOpen: true,
        type: 'success',
        title: 'Success',
        message: status === 'active' ? 'Job published successfully!' : 'Job saved as draft.',
        onClose: () => navigate('/company')
      })
    } catch (err) {
      setModal({
        isOpen: true,
        type: 'error',
        title: 'Error',
        message: err.response?.data?.error?.message || 'Failed to save job.',
        onClose: () => setModal({ isOpen: false })
      })
    }
  }

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div className="flex items-center gap-4 mb-6">
        <button onClick={() => navigate(-1)} className="btn-ghost p-2 rounded-xl">
          <ArrowLeft size={20} />
        </button>
        <div>
          <h1 className="text-2xl font-bold font-display text-slate-900 dark:text-white">Post a Job</h1>
          <p className="text-slate-500 text-sm">Create a new listing for students and alumni.</p>
        </div>
      </div>

      <div className="bg-white dark:bg-gray-900 rounded-2xl border border-slate-200 dark:border-gray-800 p-6">
        <form className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="md:col-span-2">
              <label className="label">Job Title</label>
              <input {...register('title', { required: true })} className="input" placeholder="e.g. Junior Frontend Developer" />
            </div>
            
            <div>
              <label className="label">Job Type</label>
              <select {...register('job_type', { required: true })} className="input">
                <option value="full_time">Full-time</option>
                <option value="part_time">Part-time</option>
                <option value="internship">Internship</option>
                <option value="contract">Contract</option>
              </select>
            </div>

            <div>
              <label className="label">Experience Level</label>
              <select {...register('experience_level')} className="input">
                <option value="entry">Entry-level (0-1 yr)</option>
                <option value="junior">Junior (1-3 yrs)</option>
                <option value="mid">Mid-level (3-5 yrs)</option>
              </select>
            </div>

            <div>
              <label className="label">Location</label>
              <input {...register('location')} className="input" placeholder="e.g. Lagos, Nigeria" />
            </div>

            <div className="flex items-center mt-8">
              <label className="flex items-center gap-3 cursor-pointer">
                <input type="checkbox" {...register('is_remote')} className="w-5 h-5 rounded border-slate-300 text-brand-600 focus:ring-brand-500" />
                <span className="text-sm font-medium text-slate-700 dark:text-slate-300">This is a remote position</span>
              </label>
            </div>

            <div>
              <label className="label">Salary Range (Min)</label>
              <input type="number" {...register('salary_min')} className="input" placeholder="e.g. 150000" />
            </div>

            <div>
              <label className="label">Salary Range (Max)</label>
              <input type="number" {...register('salary_max')} className="input" placeholder="e.g. 300000" />
            </div>

            <div className="md:col-span-2">
              <label className="label">Job Description</label>
              <textarea {...register('description', { required: true })} className="input min-h-[150px]" placeholder="Describe the role..."></textarea>
            </div>

            <div className="md:col-span-2">
              <label className="label">Requirements</label>
              <textarea {...register('requirements')} className="input min-h-[100px]" placeholder="List requirements..."></textarea>
            </div>

            <div className="md:col-span-2">
              <label className="label">Tags (comma separated)</label>
              <input {...register('tags_input')} className="input" placeholder="React, Node.js, Design" />
            </div>

            <div>
              <label className="label">Application Deadline</label>
              <input type="date" {...register('application_deadline')} className="input" />
            </div>
            
            <div>
              <label className="label">Application Method</label>
              <select {...register('application_method')} className="input">
                <option value="platform">On Platform (Silog)</option>
                <option value="external">External Website</option>
              </select>
            </div>
            
            <div className="md:col-span-2">
              <label className="label">External Application URL (if applicable)</label>
              <input type="url" {...register('external_apply_url')} className="input" placeholder="https://..." />
            </div>
          </div>

          <div className="flex gap-4 pt-4 border-t border-slate-100 dark:border-gray-800">
            <button
              type="button"
              onClick={handleSubmit((data) => onSubmit(data, 'draft'))}
              disabled={isSubmitting}
              className="btn-secondary flex items-center gap-2"
            >
              <Save size={18} /> Save as Draft
            </button>
            <button
              type="button"
              onClick={handleSubmit((data) => onSubmit(data, 'active'))}
              disabled={isSubmitting}
              className="btn-primary flex items-center gap-2"
            >
              {isSubmitting ? <Loader2 size={18} className="animate-spin" /> : <Send size={18} />}
              Publish Job
            </button>
          </div>
        </form>
      </div>

      <MessageModal
        isOpen={modal.isOpen}
        type={modal.type}
        title={modal.title}
        message={modal.message}
        onClose={modal.onClose}
      />
    </div>
  )
}
