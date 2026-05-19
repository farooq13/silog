import { useState, useEffect } from 'react';
import api from '@/api/client';
import { useAuth } from '@/context/AuthContext';
import MessageModal from '@/components/shared/MessageModal';

export default function StudentRecommendationsPage() {
  const { user } = useAuth();
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [supervisors, setSupervisors] = useState([]); // This would ideally be fetched based on assignment
  const [messageDialog, setMessageDialog] = useState(null);

  useEffect(() => {
    fetchRequests();
    fetchSupervisors();
  }, []);

  const fetchRequests = async () => {
    try {
      const response = await api.get('/recommendations/requests/');
      setRequests(response.data.results || response.data);
    } catch (error) {
      console.error('Failed to fetch requests', error);
    } finally {
      setLoading(false);
    }
  };

  const fetchSupervisors = async () => {
    // In a real app, this would fetch the student's assigned supervisor.
    // For now, we'll fetch all supervisors for MVP purposes.
    try {
      const response = await api.get('/auth/users/?role=supervisor');
      setSupervisors(response.data.results || response.data);
    } catch (error) {
      console.error('Failed to fetch supervisors', error);
    }
  };

    const RequestModal = () => {
    const [formData, setFormData] = useState({
      supervisor: '',
      purpose: 'Job Application',
      deadline: '',
      student_note: ''
    });
    const [searchQuery, setSearchQuery] = useState('');

    const filteredSupervisors = supervisors.filter(s => 
      `${s.first_name} ${s.last_name}`.toLowerCase().includes(searchQuery.toLowerCase())
    );

    const handleSubmit = async (e) => {
      e.preventDefault();
      try {
        await api.post('/recommendations/requests/', formData);
        setShowModal(false);
        fetchRequests();
      } catch (error) {
        console.error('Failed to submit request', error);
        setMessageDialog({ 
          title: 'Request Failed', 
          message: 'Failed to submit request. Please ensure you have not exceeded 3 pending requests.', 
          type: 'error' 
        });
      }
    };

    return (
      <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
        <div className="bg-white dark:bg-gray-800 rounded-2xl w-full max-w-lg overflow-hidden shadow-2xl">
          <div className="p-6 border-b border-gray-100 dark:border-gray-700 flex justify-between items-center">
            <h2 className="text-xl font-bold font-display text-gray-900 dark:text-white">Request Recommendation</h2>
            <button onClick={() => setShowModal(false)} className="text-gray-400 hover:text-gray-500">
              <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>
          <form onSubmit={handleSubmit} className="p-6 space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Supervisor</label>
              <input 
                type="text" 
                placeholder="Search supervisor by name..." 
                className="w-full rounded-t-xl border border-b-0 border-gray-200 dark:border-gray-600 bg-white dark:bg-gray-700 px-4 py-2 mb-0"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
              <select 
                required
                className="w-full rounded-b-xl border border-gray-200 dark:border-gray-600 bg-white dark:bg-gray-700 px-4 py-2"
                value={formData.supervisor}
                onChange={(e) => setFormData({...formData, supervisor: e.target.value})}
                size={filteredSupervisors.length > 0 ? Math.min(filteredSupervisors.length + 1, 4) : 2}
              >
                <option value="" disabled>-- Select from the list below --</option>
                {filteredSupervisors.map(s => (
                  <option key={s.id} value={s.id}>{s.first_name} {s.last_name} {s.institution ? `(${s.institution})` : ''}</option>
                ))}
              </select>
              {filteredSupervisors.length === 0 && <p className="text-xs text-red-500 mt-1">No supervisors found.</p>}
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Purpose</label>
              <select 
                required
                className="w-full rounded-xl border border-gray-200 dark:border-gray-600 bg-white dark:bg-gray-700 px-4 py-2"
                value={formData.purpose}
                onChange={(e) => setFormData({...formData, purpose: e.target.value})}
              >
                <option value="Job Application">Job Application</option>
                <option value="Graduate School Admission">Graduate School Admission</option>
                <option value="Scholarship">Scholarship</option>
                <option value="Professional Certification">Professional Certification</option>
                <option value="Other">Other</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Deadline Date</label>
              <input 
                type="date"
                required
                className="w-full rounded-xl border border-gray-200 dark:border-gray-600 bg-white dark:bg-gray-700 px-4 py-2"
                value={formData.deadline}
                onChange={(e) => setFormData({...formData, deadline: e.target.value})}
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Personal Note (Optional)</label>
              <textarea 
                className="w-full rounded-xl border border-gray-200 dark:border-gray-600 bg-white dark:bg-gray-700 px-4 py-2"
                rows="3"
                value={formData.student_note}
                onChange={(e) => setFormData({...formData, student_note: e.target.value})}
                placeholder="Remind them of a specific project..."
              ></textarea>
            </div>
            <div className="pt-4 flex justify-end gap-3">
              <button type="button" onClick={() => setShowModal(false)} className="px-5 py-2 rounded-xl text-gray-700 hover:bg-gray-100 font-medium">Cancel</button>
              <button type="submit" className="px-5 py-2 rounded-xl bg-brand-600 text-white font-medium hover:bg-brand-700">Send Request</button>
            </div>
          </form>
        </div>
      </div>
    );
  };

  const getStatusColor = (status) => {
    switch(status) {
      case 'completed': return 'bg-green-100 text-green-800';
      case 'pending': return 'bg-yellow-100 text-yellow-800';
      case 'in_progress': return 'bg-blue-100 text-blue-800';
      case 'declined': return 'bg-red-100 text-red-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  if (loading) return <div>Loading...</div>;

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-bold font-display text-gray-900 dark:text-white">Recommendations</h1>
          <p className="text-gray-500 dark:text-gray-400">Manage your professional recommendation letters.</p>
        </div>
        <button 
          onClick={() => setShowModal(true)}
          className="bg-brand-600 hover:bg-brand-700 text-white px-5 py-2.5 rounded-xl font-medium transition-colors shadow-sm"
        >
          Request Recommendation
        </button>
      </div>

      {showModal && <RequestModal />}

      <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-sm border border-gray-100 dark:border-gray-700 overflow-hidden">
        {requests.length === 0 ? (
          <div className="p-12 text-center text-gray-500">
            <svg className="w-12 h-12 mx-auto mb-4 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
            </svg>
            <p className="text-lg font-medium text-gray-900 dark:text-white mb-1">No requests yet</p>
            <p>You haven't requested any recommendation letters yet.</p>
          </div>
        ) : (
          <ul className="divide-y divide-gray-100 dark:divide-gray-700">
            {requests.map((req) => (
              <li key={req.id} className="p-6 flex items-center justify-between hover:bg-gray-50 dark:hover:bg-gray-800/50 transition-colors">
                <div>
                  <h3 className="text-lg font-medium text-gray-900 dark:text-white">{req.purpose}</h3>
                  <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
                    Supervisor: {req.supervisor_details?.first_name} {req.supervisor_details?.last_name}
                  </p>
                  <p className="text-sm text-gray-500 dark:text-gray-400">
                    Deadline: {new Date(req.deadline).toLocaleDateString()}
                  </p>
                </div>
                <div className="flex items-center gap-4">
                  <span className={`px-3 py-1 rounded-full text-xs font-medium uppercase tracking-wider ${getStatusColor(req.status)}`}>
                    {req.status.replace('_', ' ')}
                  </span>
                  {req.status === 'completed' && req.recommendations && req.recommendations.length > 0 && (
                    <a 
                      href={req.recommendations[0].file_url} 
                      target="_blank" 
                      rel="noopener noreferrer"
                      className="text-brand-600 hover:text-brand-700 font-medium"
                    >
                      Download PDF
                    </a>
                  )}
                  {req.status === 'pending' && (
                    <button 
                      onClick={async () => {
                        try {
                          await api.patch(`/recommendations/requests/${req.id}/withdraw/`);
                          fetchRequests();
                        } catch(e) { 
                          setMessageDialog({ title: 'Error', message: 'Failed to withdraw the request.', type: 'error' });
                        }
                      }}
                      className="text-red-600 hover:text-red-700 text-sm font-medium"
                    >
                      Withdraw
                    </button>
                  )}
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>

      {messageDialog && (
        <MessageModal 
          title={messageDialog.title} 
          message={messageDialog.message} 
          type={messageDialog.type} 
          onConfirm={() => setMessageDialog(null)} 
        />
      )}
    </div>
  );
}
