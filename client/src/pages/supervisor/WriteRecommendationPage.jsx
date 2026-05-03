import { useState, useEffect, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import api from '@/api/client';
import { useEditor, EditorContent } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';

const TEMPLATES = [
  {
    name: 'Software Engineering',
    content: '<p>I am pleased to recommend {{student_name}} for a Software Engineering position. During their time at {{company}}, they demonstrated strong technical skills and problem-solving abilities...</p>'
  },
  {
    name: 'Data/Analytics',
    content: '<p>I highly recommend {{student_name}} for roles in Data and Analytics. At {{company}}, they showed exceptional analytical capabilities...</p>'
  },
  {
    name: 'General Professional',
    content: '<p>It is my pleasure to recommend {{student_name}}. During their tenure at {{company}}, they proved to be a reliable and dedicated team member...</p>'
  }
];

export default function WriteRecommendationPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [recommendation, setRecommendation] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [lastSaved, setLastSaved] = useState(null);
  const [showConfirm, setShowConfirm] = useState(false);
  const [messageDialog, setMessageDialog] = useState(null);

  const editor = useEditor({
    extensions: [StarterKit],
    content: '',
    onUpdate: ({ editor }) => {
      // We will trigger auto-save in a debounce or effect
    },
  });

  const fetchRecommendation = useCallback(async () => {
    try {
      const response = await api.get(`/recommendations/${id}/`);
      setRecommendation(response.data);
      if (editor && response.data.content_html && editor.getHTML() === '<p></p>') {
        editor.commands.setContent(response.data.content_html);
      }
    } catch (error) {
      console.error('Failed to fetch recommendation', error);
      setMessageDialog({ title: 'Error', message: 'Failed to load recommendation details.', type: 'error' });
    } finally {
      setLoading(false);
    }
  }, [id, editor]);

  useEffect(() => {
    fetchRecommendation();
  }, [fetchRecommendation]);

  // Auto-save logic
  useEffect(() => {
    if (!editor || !recommendation) return;

    const interval = setInterval(async () => {
      const currentHtml = editor.getHTML();
      if (currentHtml !== recommendation.content_html) {
        setSaving(true);
        try {
          await api.patch(`/recommendations/${id}/`, { content_html: currentHtml });
          setRecommendation(prev => ({ ...prev, content_html: currentHtml }));
          setLastSaved(new Date());
        } catch (e) {
          console.error("Auto-save failed", e);
        } finally {
          setSaving(false);
        }
      }
    }, 30000); // 30 seconds

    return () => clearInterval(interval);
  }, [editor, id, recommendation]);

  const handleTemplateSelect = (templateContent) => {
    if (!recommendation) return;
    
    // Auto-fill placeholders
    let content = templateContent
      .replace(/\{\{student_name\}\}/g, recommendation.request?.student_details?.first_name + ' ' + recommendation.request?.student_details?.last_name || 'the student')
      .replace(/\{\{company\}\}/g, recommendation.request?.supervisor_details?.company_name || 'our organization');
      
    editor.commands.setContent(content);
  };

  const handleOpenConfirm = () => {
    setShowConfirm(true);
  };

  const handleConfirmSubmit = async () => {
    setShowConfirm(false);
    setSaving(true);
    try {
      // Save latest content first
      await api.patch(`/recommendations/${id}/`, { content_html: editor.getHTML() });
      // Then submit
      await api.post(`/recommendations/${id}/submit/`);
      setMessageDialog({ 
        title: 'Success!', 
        message: 'Recommendation submitted successfully.', 
        type: 'success',
        onConfirm: () => navigate('/supervisor/recommendations')
      });
    } catch (error) {
      console.error('Failed to submit', error);
      setMessageDialog({ title: 'Submission Failed', message: 'There was an error submitting the recommendation.', type: 'error' });
    } finally {
      setSaving(false);
    }
  };

  const ConfirmModal = () => (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-white dark:bg-gray-800 rounded-2xl w-full max-w-sm overflow-hidden shadow-2xl p-6">
        <h3 className="text-lg font-bold text-gray-900 dark:text-white mb-2">Confirm Submission</h3>
        <p className="text-gray-500 dark:text-gray-400 mb-6 text-sm">
          Are you sure you want to submit? This action cannot be undone and will permanently generate the final PDF for the student.
        </p>
        <div className="flex justify-end gap-3">
          <button onClick={() => setShowConfirm(false)} className="px-4 py-2 rounded-xl text-gray-700 hover:bg-gray-100 font-medium text-sm">Cancel</button>
          <button onClick={handleConfirmSubmit} className="px-4 py-2 rounded-xl bg-brand-600 text-white font-medium hover:bg-brand-700 text-sm">Yes, Submit</button>
        </div>
      </div>
    </div>
  );

  const MessageModal = ({ dialog }) => (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-[60] p-4">
      <div className="bg-white dark:bg-gray-800 rounded-2xl w-full max-w-sm overflow-hidden shadow-2xl p-6 text-center">
        <div className={`w-12 h-12 rounded-full mx-auto flex items-center justify-center mb-4 ${dialog.type === 'success' ? 'bg-green-100 text-green-600' : 'bg-red-100 text-red-600'}`}>
          {dialog.type === 'success' ? (
            <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" /></svg>
          ) : (
            <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg>
          )}
        </div>
        <h3 className="text-lg font-bold text-gray-900 dark:text-white mb-2">{dialog.title}</h3>
        <p className="text-gray-500 dark:text-gray-400 mb-6 text-sm">{dialog.message}</p>
        <button 
          onClick={() => {
            setMessageDialog(null);
            if (dialog.onConfirm) dialog.onConfirm();
          }} 
          className={`w-full py-2 rounded-xl text-white font-medium ${dialog.type === 'success' ? 'bg-green-600 hover:bg-green-700' : 'bg-red-600 hover:bg-red-700'}`}
        >
          Okay
        </button>
      </div>
    </div>
  );

  if (loading) return <div>Loading...</div>;
  if (!recommendation) return <div>Not found</div>;

  const charCount = editor?.getText().length || 0;

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div className="flex justify-between items-end">
        <div>
          <h1 className="text-2xl font-bold font-display text-gray-900 dark:text-white">Write Recommendation</h1>
          <p className="text-gray-500 dark:text-gray-400">
            For {recommendation.request?.student_details?.first_name} {recommendation.request?.student_details?.last_name}
          </p>
        </div>
        <div className="text-sm text-gray-500">
          {saving ? 'Saving...' : lastSaved ? `Last saved at ${lastSaved.toLocaleTimeString()}` : 'All changes saved'}
        </div>
      </div>

      <div className="grid grid-cols-4 gap-6">
        <div className="col-span-3 bg-white dark:bg-gray-800 rounded-2xl shadow-sm border border-gray-100 dark:border-gray-700 overflow-hidden flex flex-col min-h-[600px]">
          {/* Editor Toolbar */}
          <div className="border-b border-gray-100 dark:border-gray-700 p-2 flex gap-1 bg-gray-50 dark:bg-gray-900/50">
            <button
              onClick={() => editor.chain().focus().toggleBold().run()}
              className={`p-2 rounded hover:bg-gray-200 dark:hover:bg-gray-700 ${editor?.isActive('bold') ? 'bg-gray-200 dark:bg-gray-700' : ''}`}
            >
              <b className="font-serif">B</b>
            </button>
            <button
              onClick={() => editor.chain().focus().toggleItalic().run()}
              className={`p-2 rounded hover:bg-gray-200 dark:hover:bg-gray-700 ${editor?.isActive('italic') ? 'bg-gray-200 dark:bg-gray-700' : ''}`}
            >
              <i className="font-serif">I</i>
            </button>
            <button
              onClick={() => editor.chain().focus().toggleBulletList().run()}
              className={`p-2 rounded hover:bg-gray-200 dark:hover:bg-gray-700 ${editor?.isActive('bulletList') ? 'bg-gray-200 dark:bg-gray-700' : ''}`}
            >
              <span className="font-serif">•</span>
            </button>
          </div>
          
          {/* Editor Area */}
          <div className="p-6 flex-grow prose prose-brand max-w-none dark:prose-invert">
            <EditorContent editor={editor} className="min-h-[400px] outline-none" />
          </div>
          
          {/* Editor Footer */}
          <div className="border-t border-gray-100 dark:border-gray-700 p-4 flex justify-between items-center bg-gray-50 dark:bg-gray-900/50">
            <div className="text-sm text-gray-500">
              {charCount} characters
            </div>
            <button 
              onClick={handleOpenConfirm}
              disabled={saving}
              className="bg-brand-600 hover:bg-brand-700 disabled:opacity-50 text-white px-6 py-2 rounded-xl font-medium transition-colors"
            >
              Submit & Generate PDF
            </button>
          </div>
        </div>

        <div className="col-span-1 space-y-4">
          <div className="bg-white dark:bg-gray-800 p-4 rounded-xl shadow-sm border border-gray-100 dark:border-gray-700">
            <h3 className="font-bold text-gray-900 dark:text-white mb-3">Templates</h3>
            <div className="space-y-2">
              {TEMPLATES.map((t, idx) => (
                <button
                  key={idx}
                  onClick={() => handleTemplateSelect(t.content)}
                  className="w-full text-left px-3 py-2 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700 text-sm font-medium text-brand-600 dark:text-brand-400 border border-gray-100 dark:border-gray-700"
                >
                  {t.name}
                </button>
              ))}
            </div>
          </div>
          
          <div className="bg-amber-50 dark:bg-amber-900/20 p-4 rounded-xl border border-amber-100 dark:border-amber-900/50">
            <h3 className="font-bold text-amber-900 dark:text-amber-400 mb-1 text-sm">Request Details</h3>
            <p className="text-xs text-amber-800 dark:text-amber-500 mb-2">
              <strong>Purpose:</strong> {recommendation.request?.purpose}
            </p>
            {recommendation.request?.student_note && (
              <p className="text-xs text-amber-800 dark:text-amber-500 italic">
                "{recommendation.request.student_note}"
              </p>
            )}
          </div>
        </div>
      </div>

      {showConfirm && <ConfirmModal />}
      {messageDialog && <MessageModal dialog={messageDialog} />}
    </div>
  );
}
