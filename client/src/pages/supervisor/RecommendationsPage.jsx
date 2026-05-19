import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import api from '@/api/client';
import MessageModal from '@/components/shared/MessageModal';
import PromptModal from '@/components/shared/PromptModal';

export default function SupervisorRecommendationsPage() {
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [messageDialog, setMessageDialog] = useState(null);
  const [promptDialog, setPromptDialog] = useState(null);

  useEffect(() => {
    fetchRequests();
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

  const handleAction = async (id, action, data = {}) => {
    try {
      await api.patch(`/recommendations/requests/${id}/${action}/`, data);
      setMessageDialog({ title: 'Success', message: `Successfully ${action}ed request.`, type: 'success' });
      fetchRequests();
    } catch (error) {
      console.error(`Failed to ${action} request`, error);
      setMessageDialog({ title: 'Error', message: `Failed to ${action} request.`, type: 'error' });
    }
  };

  const getUrgencyColor = (deadline) => {
    if (!deadline) return 'bg-gray-100 text-gray-800';
    const daysLeft = (new Date(deadline) - new Date()) / (1000 * 60 * 60 * 24);
    if (daysLeft < 3) return 'bg-red-100 text-red-800';
    if (daysLeft <= 7) return 'bg-amber-100 text-amber-800';
    return 'bg-green-100 text-green-800';
  };

  const getUrgencyText = (deadline) => {
    if (!deadline) return 'No deadline';
    const daysLeft = Math.ceil((new Date(deadline) - new Date()) / (1000 * 60 * 60 * 24));
    if (daysLeft < 0) return 'Overdue';
    if (daysLeft === 0) return 'Today';
    return `${daysLeft} days left`;
  };

  if (loading) return <div>Loading...</div>;

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-bold font-display text-gray-900 dark:text-white">Recommendations Queue</h1>
          <p className="text-gray-500 dark:text-gray-400">Manage recommendation requests from your students.</p>
        </div>
      </div>

      <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-sm border border-gray-100 dark:border-gray-700 overflow-hidden">
        {requests.length === 0 ? (
          <div className="p-12 text-center text-gray-500">
            <p className="text-lg font-medium text-gray-900 dark:text-white mb-1">Queue is empty</p>
            <p>You have no pending recommendation requests.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-gray-50 dark:bg-gray-900/50 border-b border-gray-200 dark:border-gray-700 text-xs uppercase tracking-wider text-gray-500 dark:text-gray-400">
                  <th className="p-4 font-medium">Student Name</th>
                  <th className="p-4 font-medium">Purpose</th>
                  <th className="p-4 font-medium">Date Requested</th>
                  <th className="p-4 font-medium">Urgency</th>
                  <th className="p-4 font-medium">Status</th>
                  <th className="p-4 font-medium text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 dark:divide-gray-700">
                {requests.map((req) => (
                  <tr key={req.id} className="hover:bg-gray-50 dark:hover:bg-gray-800/50 transition-colors">
                    <td className="p-4">
                      <div className="font-medium text-gray-900 dark:text-white">
                        {req.student_details?.first_name} {req.student_details?.last_name}
                      </div>
                      <div className="text-sm text-gray-500">{req.student_details?.email}</div>
                    </td>
                    <td className="p-4 text-gray-700 dark:text-gray-300">{req.purpose}</td>
                    <td className="p-4 text-sm text-gray-500">
                      {new Date(req.created_at).toLocaleDateString()}
                    </td>
                    <td className="p-4">
                      {req.status === 'pending' || req.status === 'accepted' || req.status === 'in_progress' ? (
                        <span className={`px-2.5 py-1 rounded-full text-xs font-medium ${getUrgencyColor(req.deadline)}`}>
                          {getUrgencyText(req.deadline)}
                        </span>
                      ) : (
                        <span className="text-gray-400 text-sm">-</span>
                      )}
                    </td>
                    <td className="p-4">
                      <span className={`px-2.5 py-1 rounded-full text-xs font-medium uppercase tracking-wider bg-gray-100 text-gray-800`}>
                        {req.status.replace('_', ' ')}
                      </span>
                    </td>
                    <td className="p-4 text-right space-x-2">
                      {req.status === 'pending' && (
                        <>
                          <button 
                            onClick={() => handleAction(req.id, 'accept')}
                            className="px-3 py-1 bg-brand-50 text-brand-700 hover:bg-brand-100 rounded-lg text-sm font-medium transition-colors"
                          >
                            Accept
                          </button>
                          <button 
                            onClick={() => {
                              setPromptDialog({
                                id: req.id,
                                title: "Decline Request",
                                message: `Please provide a reason for declining the recommendation request from ${req.student_details?.first_name}.`,
                                placeholder: "e.g. I did not directly supervise this student..."
                              });
                            }}
                            className="px-3 py-1 text-red-600 hover:bg-red-50 rounded-lg text-sm font-medium transition-colors"
                          >
                            Decline
                          </button>
                        </>
                      )}
                      {(req.status === 'accepted' || req.status === 'in_progress') && req.recommendations && req.recommendations.length > 0 && (
                        <Link 
                          to={`/supervisor/recommendations/${req.recommendations[0].id}/write`}
                          className="px-4 py-1.5 bg-brand-600 hover:bg-brand-700 text-white rounded-lg text-sm font-medium transition-colors inline-block"
                        >
                          Write Letter
                        </Link>
                      )}
                      {req.status === 'completed' && req.recommendations && req.recommendations.length > 0 && (
                        <a 
                          href={req.recommendations[0].file_url} 
                          target="_blank" 
                          rel="noopener noreferrer"
                          className="text-brand-600 hover:text-brand-700 text-sm font-medium"
                        >
                          View PDF
                        </a>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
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

      {promptDialog && (
        <PromptModal
          title={promptDialog.title}
          message={promptDialog.message}
          placeholder={promptDialog.placeholder}
          onCancel={() => setPromptDialog(null)}
          onConfirm={(reason) => {
            setPromptDialog(null);
            handleAction(promptDialog.id, 'decline', { decline_reason: reason });
          }}
        />
      )}
    </div>
  );
}
