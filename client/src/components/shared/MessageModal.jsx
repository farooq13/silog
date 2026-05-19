import { CheckCircle2, XCircle, AlertCircle } from 'lucide-react'

export default function MessageModal({ isOpen = true, type = 'success', title, message, onClose, onConfirm }) {
  if (!isOpen) return null

  const getIcon = () => {
    switch (type) {
      case 'success':
        return <CheckCircle2 className="w-12 h-12 text-green-500 mx-auto" />
      case 'error':
        return <XCircle className="w-12 h-12 text-red-500 mx-auto" />
      default:
        return <AlertCircle className="w-12 h-12 text-amber-500 mx-auto" />
    }
  }

  const handleAction = onClose || onConfirm

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-fade-in">
      <div className="bg-white dark:bg-gray-900 rounded-3xl shadow-xl w-full max-w-md p-6 text-center overflow-hidden animate-slide-up">
        <div className="mb-4">
          {getIcon()}
        </div>
        <h3 className="text-xl font-bold font-display text-slate-900 dark:text-white mb-2">{title}</h3>
        <p className="text-sm text-slate-500 dark:text-slate-400 mb-6">{message}</p>
        <button
          onClick={handleAction}
          className="btn-primary w-full py-2.5 rounded-xl text-sm font-semibold hover:opacity-90 transition-all duration-150"
        >
          {onConfirm ? 'Okay' : 'Dismiss'}
        </button>
      </div>
    </div>
  )
}
