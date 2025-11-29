import React, { useState, useEffect, useRef } from 'react';
import { ParkingSlot, SlotStatus } from '../types';
import { Car, Clock, MapPin } from 'lucide-react';

interface SlotCardProps {
  slot: ParkingSlot;
  onClick?: () => void;
  isAdmin?: boolean;
  isAnalyzing?: boolean;
}

const SlotCard: React.FC<SlotCardProps> = ({ slot, onClick, isAdmin, isAnalyzing }) => {
  const [justBooked, setJustBooked] = useState(false);
  const prevStatusRef = useRef(slot.status);

  useEffect(() => {
    // Check if status changed from AVAILABLE to BOOKED
    if (prevStatusRef.current === SlotStatus.AVAILABLE && slot.status === SlotStatus.BOOKED) {
      setJustBooked(true);
      const timer = setTimeout(() => setJustBooked(false), 800); // Duration matches animation
      return () => clearTimeout(timer);
    }
    prevStatusRef.current = slot.status;
  }, [slot.status]);

  const getStatusColor = (status: SlotStatus) => {
    switch (status) {
      case SlotStatus.AVAILABLE:
        return 'bg-green-50 border-green-200 hover:border-green-400';
      case SlotStatus.BOOKED:
        return 'bg-yellow-50 border-yellow-200 hover:border-yellow-400';
      case SlotStatus.OCCUPIED:
        return 'bg-red-50 border-red-200 hover:border-red-400';
    }
  };

  const getStatusIconColor = (status: SlotStatus) => {
    switch (status) {
      case SlotStatus.AVAILABLE: return 'text-green-600';
      case SlotStatus.BOOKED: return 'text-yellow-600';
      case SlotStatus.OCCUPIED: return 'text-red-600';
    }
  };

  return (
    <div
      onClick={slot.status === SlotStatus.AVAILABLE || isAdmin ? onClick : undefined}
      className={`relative p-4 rounded-xl border-2 transition-all duration-200 cursor-pointer shadow-sm hover:shadow-md ${getStatusColor(slot.status)} ${
        slot.status !== SlotStatus.AVAILABLE && !isAdmin ? 'opacity-90 cursor-not-allowed' : ''
      } ${justBooked ? 'animate-booking-pop z-10' : ''}`}
    >
      {isAnalyzing && (
        <div className="absolute inset-0 bg-black/10 backdrop-blur-[1px] rounded-xl z-20 flex flex-col items-center justify-center animate-pulse">
           <div className="bg-white/90 px-3 py-1 rounded-full shadow-sm text-xs font-bold text-blue-600 mb-1">
             Analyzing AI...
           </div>
        </div>
      )}

      <div className="flex justify-between items-start mb-2">
        <span className="font-bold text-lg text-slate-700">{slot.label}</span>
        <div className={`p-1.5 rounded-full bg-white shadow-sm ${getStatusIconColor(slot.status)}`}>
          <Car className="w-5 h-5" />
        </div>
      </div>
      
      <div className="space-y-1">
        <div className="flex items-center text-xs text-slate-500">
          <MapPin className="w-3 h-3 mr-1" />
          <span>{slot.distance}m from gate</span>
        </div>
        
        {slot.status !== SlotStatus.AVAILABLE && (
          <div className="flex items-center text-xs text-slate-500">
            <Clock className="w-3 h-3 mr-1" />
            <span>
              {slot.status === SlotStatus.BOOKED ? 'Reserved' : 'Occupied'}
            </span>
          </div>
        )}
      </div>

      <div className={`mt-3 text-center py-1 rounded text-xs font-bold uppercase tracking-wider ${
        slot.status === SlotStatus.AVAILABLE ? 'bg-green-200 text-green-800' :
        slot.status === SlotStatus.BOOKED ? 'bg-yellow-200 text-yellow-800' :
        'bg-red-200 text-red-800'
      }`}>
        {slot.status}
      </div>

      {/* AI Confidence Indicator (if available via props in future versions) */}
      {/* 
      {isAdmin && (
        <div className="absolute top-1 right-1">
          <div className="w-2 h-2 rounded-full bg-blue-500 animate-pulse"></div>
        </div>
      )}
      */}
    </div>
  );
};

export default SlotCard;