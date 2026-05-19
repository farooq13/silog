import { useState, useEffect } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { useForm, useFieldArray } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { ArrowLeft, Plus, X, Save, Send, Loader2, Tag } from 'lucide-react'
import { logbookApi } from '@/api/logbook'
import { cn, SKILL_CATEGORY_COLORS } from '@/utils/index.js'
import toast from 'react-hot-toast'

const schema = z.object({
  entry_date: z.string().min(1, 'Date is required'),
  title: z.string().min(3, 'Title must be at least 3 characters'),
  description: z.string().min(20, 'Description must be at least 20 characters'),
  hours: z.coerce.number().min(0.5, 'Minimum 0.5 hours').max(24, 'Maximum 24 hours'),
  status: z.enum(['draft', 'published']),
  skill_tags: z.array(z.object({
    skill_name: z.string().min(1),
    category: z.string(),
    proficiency: z.string(),
  })).optional(),
})

const CATEGORIES = ['technical', 'soft_skill', 'tool', 'language_framework']
const PROFICIENCIES = ['beginner', 'intermediate', 'advanced', 'expert']

export default function NewEntryPage() {
  const { id } = useParams()
  const isEditing = Boolean(id)
  const navigate = useNavigate()
  const queryClient = useQueryClient()

  const [newSkill, setNewSkill] = useState({ skill_name: '', category: 'technical', proficiency: 'beginner' })
  const [apiError, setApiError] = useState('')

  const { data: existing } = useQuery({
    queryKey: ['logbook', id],
    queryFn: () => logbookApi.get(id).then(r => r.data),
    enabled: isEditing,
  })

  const today = new Date().toISOString().split('T')[0]

  const { register, handleSubmit, control, watch, setValue, formState: { errors } } = useForm({
    resolver: zodResolver(schema),
    defaultValues: {
      entry_date: today,
      title: '',
      description: '',
      hours: '',
      status: 'draft',
      skill_tags: [],
    },
  })

  const { fields: skillFields, append, remove } = useFieldArray({ control, name: 'skill_tags' })

  // Populate form when editing
  useEffect(() => {
    if (existing) {
      setValue('entry_date', existing.entry_date)
      setValue('title', existing.title)
      setValue('description', existing.description)
      setValue('hours', existing.hours)
      setValue('status', existing.status)
      setValue('skill_tags', existing.skill_tags || [])
    }
  }, [existing, setValue])

  const mutation = useMutation({
    mutationFn: (data) => isEditing ? logbookApi.update(id, data) : logbookApi.create(data),
    onSuccess: (res) => {
      queryClient.invalidateQueries(['logbook'])
      queryClient.invalidateQueries(['analytics'])
      toast.success(isEditing ? 'Logbook entry updated!' : 'Logbook entry created!')
      navigate(`/logbook/${res.data.id}`)
    },
    onError: (err) => {
      const msg = err.response?.data?.error?.message || 'Failed to save entry.'
      setApiError(msg)
      toast.error(msg)
    },
  })

  const addSkill = () => {
    if (!newSkill.skill_name.trim()) return
    append(newSkill)
    setNewSkill({ skill_name: '', category: 'technical', proficiency: 'beginner' })
  }

  const handleKeyDown = (e) => {
    if (e.key === 'Enter') { e.preventDefault(); addSkill() }
  }

  const descriptionLength = watch('description')?.length || 0

  return (
    <div className="max-w-2xl mx-auto animate-fade-in">
      {/* Header */}
      <div className="flex items-center gap-3 mb-6">
        <button onClick={() => navigate(-1)} className="btn-ghost p-2 rounded-xl">
          <ArrowLeft size={20} />
        </button>
        <div>
          <h1 className="page-title">{isEditing ? 'Edit Entry' : 'New Log Entry'}</h1>
          <p className="text-muted text-sm">{isEditing ? 'Update your activity record' : 'Document today\'s learning'}</p>
        </div>
      </div>

      {apiError && (
        <div className="mb-4 px-4 py-3 rounded-xl bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 text-red-700 dark:text-red-400 text-sm">
          {apiError}
        </div>
      )}

      <form onSubmit={handleSubmit((data) => mutation.mutate(data))} noValidate className="space-y-5">
        <div className="card p-6 space-y-5">
          {/* Date + Hours row */}
          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className="label">Date <span className="text-red-500">*</span></label>
              <input {...register('entry_date')} type="date" className="input" max={today} />
              {errors.entry_date && <p className="mt-1 text-xs text-red-600">{errors.entry_date.message}</p>}
            </div>
            <div>
              <label className="label">Hours worked <span className="text-red-500">*</span></label>
              <input {...register('hours')} type="number" step="0.5" min="0.5" max="24" className="input" placeholder="e.g. 8" />
              {errors.hours && <p className="mt-1 text-xs text-red-600">{errors.hours.message}</p>}
            </div>
          </div>

          {/* Title */}
          <div>
            <label className="label">Entry title <span className="text-red-500">*</span></label>
            <input {...register('title')} className="input" placeholder="What did you work on today?" />
            {errors.title && <p className="mt-1 text-xs text-red-600">{errors.title.message}</p>}
          </div>

          {/* Description */}
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="label !mb-0">Activity description <span className="text-red-500">*</span></label>
              <span className={cn('text-xs', descriptionLength < 20 ? 'text-red-500' : 'text-muted')}>
                {descriptionLength} chars
              </span>
            </div>
            <textarea
              {...register('description')}
              rows={6}
              className="input resize-none"
              placeholder="Describe your activities in detail — what you did, what you learned, any challenges you faced..."
            />
            {errors.description && <p className="mt-1 text-xs text-red-600">{errors.description.message}</p>}
          </div>
        </div>

        {/* Skills section */}
        <div className="card p-6">
          <div className="flex items-center gap-2 mb-4">
            <Tag size={16} className="text-brand-600" />
            <h3 className="section-title !text-base">Skills learned today</h3>
          </div>

          {/* Existing tags */}
          {skillFields.length > 0 && (
            <div className="flex flex-wrap gap-2 mb-4">
              {skillFields.map((field, index) => (
                <div key={field.id} className={cn('flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium', SKILL_CATEGORY_COLORS[field.category])}>
                  {field.skill_name}
                  <button type="button" onClick={() => remove(index)} className="hover:opacity-70 transition-opacity">
                    <X size={11} />
                  </button>
                </div>
              ))}
            </div>
          )}

          {/* Add skill inputs */}
          <div className="grid sm:grid-cols-3 gap-3">
            <div className="sm:col-span-1">
              <input
                value={newSkill.skill_name}
                onChange={e => setNewSkill(s => ({ ...s, skill_name: e.target.value }))}
                onKeyDown={handleKeyDown}
                className="input"
                placeholder="Skill name (e.g. React)"
              />
            </div>
            <div>
              <select value={newSkill.category} onChange={e => setNewSkill(s => ({ ...s, category: e.target.value }))} className="input">
                {CATEGORIES.map(c => <option key={c} value={c}>{c.replace('_', ' ')}</option>)}
              </select>
            </div>
            <div>
              <select value={newSkill.proficiency} onChange={e => setNewSkill(s => ({ ...s, proficiency: e.target.value }))} className="input">
                {PROFICIENCIES.map(p => <option key={p} value={p}>{p}</option>)}
              </select>
            </div>
          </div>
          <button type="button" onClick={addSkill} className="btn-ghost btn-sm mt-3">
            <Plus size={14} /> Add skill
          </button>
        </div>

        {/* Actions */}
        <div className="flex gap-3 pb-4">
          <button
            type="submit"
            onClick={() => setValue('status', 'draft')}
            disabled={mutation.isPending}
            className="btn-secondary flex-1"
          >
            <Save size={16} /> Save draft
          </button>
          <button
            type="submit"
            onClick={() => setValue('status', 'published')}
            disabled={mutation.isPending}
            className="btn-primary flex-1"
          >
            {mutation.isPending ? <Loader2 size={16} className="animate-spin" /> : <><Send size={16} /> Publish</>}
          </button>
        </div>
      </form>
    </div>
  )
}
