import { useState, useEffect } from 'react';
import { useForm } from 'react-hook-form';
import api from '@/api/client';
import { Loader2, Check, FileText } from 'lucide-react';

export default function LetterheadConfig() {
  const [config, setConfig] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState('');

  const { register, handleSubmit, reset } = useForm({
    defaultValues: {
      company_name: '',
      company_logo_url: '',
      supervisor_title: '',
      address_line: '',
      signature_url: ''
    }
  });

  useEffect(() => {
    const fetchConfig = async () => {
      try {
        const res = await api.get('/recommendations/letterhead/');
        if (res.data.results && res.data.results.length > 0) {
          const data = res.data.results[0];
          setConfig(data);
          reset(data);
        }
      } catch (e) {
        console.error('Failed to fetch letterhead config');
      } finally {
        setLoading(false);
      }
    };
    fetchConfig();
  }, [reset]);

  const onSubmit = async (data) => {
    setError('');
    try {
      if (config) {
        await api.patch(`/recommendations/letterhead/${config.id}/`, data);
      } else {
        const res = await api.post('/recommendations/letterhead/', data);
        setConfig(res.data);
      }
      setSaved(true);
      setTimeout(() => setSaved(false), 2000);
    } catch (e) {
      setError('Failed to save letterhead configuration.');
    }
  };

  if (loading) return <div className="p-4 text-center"><Loader2 className="animate-spin mx-auto text-brand-600" /></div>;

  return (
    <div className="card p-6">
      <h3 className="section-title flex items-center gap-2 mb-5">
        <FileText size={16} /> Recommendation Letterhead
      </h3>
      <p className="text-sm text-gray-500 mb-4">
        Configure the letterhead used for PDF generation when you write recommendation letters.
      </p>
      
      {error && (
        <div className="mb-4 px-4 py-3 rounded-xl bg-red-50 text-red-700 text-sm">
          {error}
        </div>
      )}
      
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
        <div>
          <label className="label">Company/Institution Name</label>
          <input {...register('company_name')} className="input" placeholder="e.g. Silog Technologies" />
        </div>
        <div>
          <label className="label">Your Title</label>
          <input {...register('supervisor_title')} className="input" placeholder="e.g. Senior Engineering Manager" />
        </div>
        <div>
          <label className="label">Company Logo URL (Optional)</label>
          <input {...register('company_logo_url')} type="url" className="input" placeholder="https://..." />
        </div>
        <div>
          <label className="label">Digital Signature URL (Optional)</label>
          <input {...register('signature_url')} type="url" className="input" placeholder="https://..." />
        </div>
        <div>
          <label className="label">Address Line</label>
          <textarea {...register('address_line')} className="input resize-none" rows={2} placeholder="123 Tech Park, Lagos..." />
        </div>
        <button type="submit" className="btn-primary w-full">
          {saved ? <><Check size={16} /> Saved!</> : 'Save Letterhead'}
        </button>
      </form>
    </div>
  );
}
