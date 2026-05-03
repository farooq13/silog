import { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import api from '@/api/client';

export default function VerifyRecommendationPage() {
  const { document_id } = useParams();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    const verifyDoc = async () => {
      try {
        const response = await api.get(`/recommendations/verify/${document_id}/`);
        setData(response.data);
        setError(null);
      } catch (err) {
        setError('Document not found or invalid.');
        setData(null);
      } finally {
        setLoading(false);
      }
    };
    verifyDoc();
  }, [document_id]);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50 dark:bg-gray-900">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-brand-600"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-[#0b0f19] flex flex-col items-center justify-center p-4">
      <div className="max-w-md w-full bg-white dark:bg-gray-800 rounded-2xl shadow-xl overflow-hidden border border-gray-100 dark:border-gray-700">
        <div className="p-8 text-center">
          <div className="w-16 h-16 bg-brand-100 dark:bg-brand-900/30 rounded-full flex items-center justify-center mx-auto mb-6">
            {error ? (
              <svg className="w-8 h-8 text-red-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            ) : (
              <svg className="w-8 h-8 text-brand-600 dark:text-brand-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            )}
          </div>
          
          <h1 className="text-2xl font-bold font-display text-gray-900 dark:text-white mb-2">
            {error ? 'Verification Failed' : 'Document Verified'}
          </h1>
          
          {error ? (
            <p className="text-gray-500 dark:text-gray-400 mb-8">{error}</p>
          ) : (
            <div className="space-y-4 text-left mb-8 mt-6">
              <div className="bg-gray-50 dark:bg-gray-900/50 p-4 rounded-xl border border-gray-100 dark:border-gray-700">
                <p className="text-sm text-gray-500 dark:text-gray-400">Student</p>
                <p className="font-medium text-gray-900 dark:text-white">{data.student_name}</p>
              </div>
              <div className="bg-gray-50 dark:bg-gray-900/50 p-4 rounded-xl border border-gray-100 dark:border-gray-700">
                <p className="text-sm text-gray-500 dark:text-gray-400">Supervisor</p>
                <p className="font-medium text-gray-900 dark:text-white">{data.supervisor_name}</p>
              </div>
              <div className="bg-gray-50 dark:bg-gray-900/50 p-4 rounded-xl border border-gray-100 dark:border-gray-700 flex justify-between">
                <div>
                  <p className="text-sm text-gray-500 dark:text-gray-400">Purpose</p>
                  <p className="font-medium text-gray-900 dark:text-white">{data.purpose}</p>
                </div>
                <div className="text-right">
                  <p className="text-sm text-gray-500 dark:text-gray-400">Issued On</p>
                  <p className="font-medium text-gray-900 dark:text-white">
                    {new Date(data.submitted_at).toLocaleDateString()}
                  </p>
                </div>
              </div>
            </div>
          )}
          
          <Link to="/" className="inline-block text-brand-600 dark:text-brand-400 font-medium hover:text-brand-700 transition-colors">
            Return to Silog Homepage
          </Link>
        </div>
      </div>
    </div>
  );
}
