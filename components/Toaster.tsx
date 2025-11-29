import React from 'react';
import { useParking } from '../context/ParkingContext';
import { X, CheckCircle, AlertCircle, Info } from 'lucide-react';

const Toaster: React.FC = () => {
  const { notifications, removeNotification } = useParking();

  if (notifications.length === 0) return null;

  return (
    <div className="fixed bottom-4 right-4 z-[60] flex flex-col space-y-2">
      {notifications.map((n) => (
        <div
          key={n.id}
          className={`flex items-center w-80 p-4 rounded-lg shadow-lg border-l-4 transform transition-all animate-[slideIn_0.3s_ease-out] ${
            n.type === 'success' ? 'bg-white border-green-500 text-slate-800' :
            n.type === 'error' ? 'bg-white border-red-500 text-slate-800' :
            'bg-white border-blue-500 text-slate-800'
          }`}
        >
          <div className="flex-shrink-0 mr-3">
            {n.type === 'success' && <CheckCircle className="w-5 h-5 text-green-500" />}
            {n.type === 'error' && <AlertCircle className="w-5 h-5 text-red-500" />}
            {n.type === 'info' && <Info className="w-5 h-5 text-blue-500" />}
          </div>
          <div className="flex-grow text-sm font-medium">{n.message}</div>
          <button onClick={() => removeNotification(n.id)} className="ml-2 text-slate-400 hover:text-slate-600">
            <X className="w-4 h-4" />
          </button>
        </div>
      ))}
    </div>
  );
};

export default Toaster;