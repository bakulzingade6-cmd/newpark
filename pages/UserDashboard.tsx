import React, { useState, useRef, useEffect } from 'react';
import { useParking } from '../context/ParkingContext';
import SlotCard from '../components/SlotCard';
import QRScanner from '../components/QRScanner';
import { SlotStatus, ParkingSlot, Ticket, NearbyParking } from '../types';
import { ArrowRight, Car, Map as MapIcon, Navigation, AlertTriangle, Upload, Loader2, CreditCard, Receipt, Clock, CheckCircle, History, Calendar, Lock, PlusCircle, MapPin, Search, Radar, List, QrCode, Ticket as TicketIcon, User, Timer, Wifi, XCircle, Crosshair, Edit2, ExternalLink, Check, Eye } from 'lucide-react';

const UserDashboard: React.FC = () => {
  const { slots, bookSlot, checkIn, checkOut, submitReport, addTicket, tickets, userProfile, registerUser, nearbyParkingSpots, extendParking, addNotification, cancelBooking, updateUserProfile } = useParking();
  
  // State for modals
  const [selectedSlot, setSelectedSlot] = useState<ParkingSlot | null>(null);
  const [vehicleNumber, setVehicleNumber] = useState('');
  
  const [showBookingModal, setShowBookingModal] = useState(false);
  const [showPaymentModal, setShowPaymentModal] = useState(false);
  const [showReportModal, setShowReportModal] = useState(false);
  const [showGatePass, setShowGatePass] = useState(false);
  const [showHistoryModal, setShowHistoryModal] = useState(false);
  const [showRegistrationModal, setShowRegistrationModal] = useState(false);
  const [showExtendModal, setShowExtendModal] = useState(false);
  const [extendHours, setExtendHours] = useState(1);
  const [showScanner, setShowScanner] = useState(false);
  const [scannerMode, setScannerMode] = useState<'payment' | 'nearby' | 'booking'>('payment'); 
  const [showEntryPass, setShowEntryPass] = useState(false);
  const [showEditProfileModal, setShowEditProfileModal] = useState(false);
  
  // Payment Success Animation State
  const [showPaymentSuccessAnim, setShowPaymentSuccessAnim] = useState(false);

  // Search & Map State
  const [searchQuery, setSearchQuery] = useState('');
  const [viewMode, setViewMode] = useState<'list' | 'radar'>('list'); 
  const [showNearbyModal, setShowNearbyModal] = useState(false);
  const [selectedNearbySpot, setSelectedNearbySpot] = useState<NearbyParking | null>(null);
  const mapRef = useRef<any>(null);
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const markersRef = useRef<any[]>([]);

  // Nearby Booking State
  const [showNearbyBookingModal, setShowNearbyBookingModal] = useState(false);
  const [bookingNearbySpot, setBookingNearbySpot] = useState<NearbyParking | null>(null);

  // Scheduled Time State
  const [scheduledTime, setScheduledTime] = useState('');

  const [ticket, setTicket] = useState<Ticket | null>(null);

  const [isUploading, setIsUploading] = useState(false);
  const [isProcessingPayment, setIsProcessingPayment] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Registration Form State
  const [regName, setRegName] = useState('');
  const [regPhone, setRegPhone] = useState('');
  const [regVehicle, setRegVehicle] = useState('');

  // Find active booking for the current user
  const activeBooking = slots.find(s => s.status === SlotStatus.BOOKED && s.vehicleNumber === userProfile?.vehicleNumber);
  
  // Timer for active booking
  const [timeLeft, setTimeLeft] = useState<string>('');

  useEffect(() => {
    let interval: ReturnType<typeof setInterval>;
    const targetSlot = showEntryPass && selectedSlot ? selectedSlot : activeBooking;

    if (targetSlot && targetSlot.bookedAt) {
      interval = setInterval(() => {
        const expiresAt = targetSlot.bookedAt! + (15 * 60 * 1000); // 15 mins
        const now = Date.now();
        const diff = expiresAt - now;

        if (diff <= 0) {
          setTimeLeft('Expired');
          clearInterval(interval);
        } else {
          const m = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
          const s = Math.floor((diff % (1000 * 60)) / 1000);
          setTimeLeft(`${m}:${s < 10 ? '0' : ''}${s}`);
        }
      }, 1000);
    }
    return () => clearInterval(interval);
  }, [activeBooking, showEntryPass, selectedSlot]);

  // Request Geolocation on load
  useEffect(() => {
    if (viewMode === 'radar' && mapRef.current) {
        if (navigator.geolocation) {
            navigator.geolocation.getCurrentPosition((position) => {
                const { latitude, longitude } = position.coords;
                mapRef.current.flyTo([latitude, longitude], 12);
                addNotification('success', 'Located your position!');
            }, () => {
                addNotification('info', 'Location access needed for nearby suggestions.');
            });
        }
    }
  }, [viewMode]);

  const availableCount = slots.filter(s => s.status === SlotStatus.AVAILABLE).length;

  // Filter nearby spots based on search
  const filteredNearbySpots = nearbyParkingSpots.filter(spot => 
    spot.name.toLowerCase().includes(searchQuery.toLowerCase()) || 
    (spot.area && spot.area.toLowerCase().includes(searchQuery.toLowerCase()))
  );

  // Leaflet Map Initialization and Update
  useEffect(() => {
    // Only initialize map if in radar (map) mode
    if (viewMode === 'radar' && mapContainerRef.current) {
      const L = (window as any).L;
      if (!L) return;

      // Initialize map if not exists
      if (!mapRef.current) {
        // Default Center of Mumbai if location not granted yet
        mapRef.current = L.map(mapContainerRef.current).setView([19.0760, 72.8777], 12);
        L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
          attribution: '&copy; OpenStreetMap contributors'
        }).addTo(mapRef.current);
      }

      // Clear existing markers
      markersRef.current.forEach(marker => mapRef.current.removeLayer(marker));
      markersRef.current = [];

      // Add new markers based on filtered results
      const markers: any[] = [];
      filteredNearbySpots.forEach(spot => {
        if (!spot.coordinates) return;
        const color = spot.availableSpots > 0 ? '#22c55e' : '#ef4444'; 
        const icon = L.divIcon({
          className: 'custom-pin',
          html: `<div style="background-color: ${color}; width: 32px; height: 32px; border-radius: 50%; border: 3px solid white; box-shadow: 0 4px 6px -1px rgba(0,0,0,0.2); display: flex; align-items: center; justify-content: center; color: white; font-weight: bold; font-size: 14px; position: relative;">
                  P
                  <div style="position: absolute; bottom: -8px; left: 50%; transform: translateX(-50%); width: 0; height: 0; border-left: 6px solid transparent; border-right: 6px solid transparent; border-top: 8px solid ${color};"></div>
                 </div>`,
          iconSize: [32, 40],
          iconAnchor: [16, 40],
          popupAnchor: [0, -40]
        });

        const marker = L.marker([spot.coordinates.lat, spot.coordinates.lng], { icon })
          .addTo(mapRef.current)
          .bindPopup(`
            <div class="text-center p-1 min-w-[150px]">
              <div class="font-bold text-slate-800 text-lg">${spot.name}</div>
              <div class="text-xs text-slate-500 mb-2 font-medium">${spot.area}</div>
              <div class="font-bold text-sm ${spot.availableSpots > 0 ? 'text-green-600' : 'text-red-500'} mb-1">
                ${spot.availableSpots > 0 ? `${spot.availableSpots} Spots Available` : 'FULL'}
              </div>
              <div class="text-xs font-semibold bg-slate-100 py-1 rounded">₹${spot.pricePerHour}/hr</div>
              <a href="https://www.google.com/maps/dir/?api=1&destination=${spot.coordinates.lat},${spot.coordinates.lng}" target="_blank" class="block mt-2 text-xs text-blue-600 hover:underline flex items-center justify-center gap-1">
                <svg xmlns="http://www.w3.org/2000/svg" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polygon points="3 11 22 2 13 21 11 13 3 11"/></svg> Get Directions
              </a>
            </div>
          `);
        
        marker.on('click', () => { setSelectedNearbySpot(spot); setShowNearbyModal(true); });
        markers.push(marker);
        markersRef.current.push(marker);
      });

      // Fly to bounds if specific search matches
      if (searchQuery && markers.length > 0) {
        const group = L.featureGroup(markers);
        mapRef.current.flyToBounds(group.getBounds(), { padding: [50, 50], maxZoom: 15, duration: 1.5 });
      }
    }
  }, [viewMode, filteredNearbySpots, searchQuery]);

  const handleViewOnMap = (spot: NearbyParking) => {
    setViewMode('radar');
    setSearchQuery(spot.name);
  };

  const handleLocateMe = () => {
    if(mapRef.current && navigator.geolocation) {
       navigator.geolocation.getCurrentPosition((position) => {
          mapRef.current.flyTo([position.coords.latitude, position.coords.longitude], 12, { duration: 1.5 });
          setSearchQuery('');
       });
    }
  };

  useEffect(() => {
    if (!userProfile) setShowRegistrationModal(true);
    else {
        // Pre-fill edit form
        setRegName(userProfile.name);
        setRegPhone(userProfile.phone);
        setRegVehicle(userProfile.vehicleNumber);
    }
  }, [userProfile]);

  const handleRegistration = (e: React.FormEvent) => {
    e.preventDefault();
    if (regName && regPhone && regVehicle) {
      registerUser({
        name: regName,
        phone: regPhone,
        vehicleNumber: regVehicle.toUpperCase(),
        registeredAt: Date.now()
      });
      setShowRegistrationModal(false);
    }
  };

  const handleUpdateProfile = (e: React.FormEvent) => {
    e.preventDefault();
    updateUserProfile({
        name: regName,
        phone: regPhone,
        vehicleNumber: regVehicle.toUpperCase()
    });
    setShowEditProfileModal(false);
  };

  const handleQRScan = (data: string) => {
    setShowScanner(false);
    addNotification('info', 'QR Code Scanned successfully.');
    if (scannerMode === 'payment') processMockPayment(false); 
    else if (scannerMode === 'nearby') confirmNearbyBooking(); 
    else if (scannerMode === 'booking') handleBook();
  };

  const openPaymentScanner = (mode: 'payment' | 'nearby' | 'booking') => {
    setScannerMode(mode);
    setShowScanner(true);
  };

  const handleSlotClick = (slot: ParkingSlot) => {
    setSelectedSlot(slot);
    if (slot.status === SlotStatus.AVAILABLE) {
      if (userProfile) setVehicleNumber(userProfile.vehicleNumber);
      else setVehicleNumber('');
      setShowBookingModal(true);
    } else if (slot.status === SlotStatus.BOOKED) {
      if (slot.vehicleNumber === userProfile?.vehicleNumber) setShowEntryPass(true);
      else addNotification('info', 'This slot is reserved by another user.');
    } else if (slot.status === SlotStatus.OCCUPIED) {
      setShowPaymentModal(true);
    }
  };

  const handleBook = () => {
    if (selectedSlot && vehicleNumber.trim()) {
      setIsProcessingPayment(true);
      
      // Simulate processing time then show success animation
      setTimeout(() => {
        setIsProcessingPayment(false);
        setShowBookingModal(false);
        
        // Show Success Animation
        setShowPaymentSuccessAnim(true);
        
        // After Animation, finalize booking and show entry pass
        setTimeout(() => {
            setShowPaymentSuccessAnim(false);
            bookSlot(selectedSlot.id, vehicleNumber);
            setVehicleNumber('');
            setScheduledTime('');
            setShowEntryPass(true);
        }, 2500); // Animation duration
      }, 1500);
    }
  };

  const handleDigitalCheckIn = () => {
    const targetSlot = selectedSlot || activeBooking;
    if (targetSlot) {
      checkIn(targetSlot.id);
      setShowEntryPass(false);
      addNotification('success', 'Gate Verified: Welcome to SmartPark!');
    }
  };

  const handleCancelBooking = () => {
    // Determine which slot to cancel. If Entry Pass modal is open, use selectedSlot.
    // Otherwise try to find the active booking for this user.
    const targetSlot = (showEntryPass && selectedSlot) ? selectedSlot : activeBooking;

    if (targetSlot) {
      if (window.confirm(`Cancel booking for ${targetSlot.label}?\n\nPolicy: You will receive a 100% REFUND of ₹50 since it is before expiry.`)) {
        cancelBooking(targetSlot.id);
        setShowEntryPass(false);
        setShowBookingModal(false);
      }
    } else {
        addNotification('error', 'No active booking found to cancel.');
    }
  };

  const handleNearbyBookClick = (spot: NearbyParking) => {
    setBookingNearbySpot(spot);
    if (userProfile) setVehicleNumber(userProfile.vehicleNumber);
    else setVehicleNumber('');
    setShowNearbyBookingModal(true);
    setShowNearbyModal(false); 
  };

  const confirmNearbyBooking = () => {
    if (!bookingNearbySpot) return;
    setIsProcessingPayment(true); 
    setTimeout(() => {
      setIsProcessingPayment(false);
      setShowNearbyBookingModal(false);
      addNotification('success', `Booking Confirmed at ${bookingNearbySpot.name}!`);
      setBookingNearbySpot(null);
      setVehicleNumber('');
    }, 1500);
  };

  const handleReportUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !selectedSlot) return;
    setIsUploading(true);
    const reader = new FileReader();
    reader.onloadend = () => {
      const base64String = reader.result as string;
      submitReport(selectedSlot.id, base64String.split(',')[1]);
      setIsUploading(false);
      setShowReportModal(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    };
    reader.readAsDataURL(file);
  };

  const calculateBill = (slot: ParkingSlot) => {
    if (!slot.occupiedAt) return 0;
    const now = Date.now();
    const durationMs = now - slot.occupiedAt;
    const durationHours = Math.max(1, Math.ceil(durationMs / (1000 * 60 * 60))); 
    return durationHours * 50; 
  };

  const processMockPayment = (isExtension: boolean = false) => {
    setIsProcessingPayment(true);
    setTimeout(() => {
      if (isExtension) {
        if (selectedSlot) extendParking(selectedSlot.id, extendHours);
        setIsProcessingPayment(false);
        setShowExtendModal(false);
        setShowPaymentModal(false); 
      } else {
        handlePaymentComplete();
        setIsProcessingPayment(false);
      }
    }, 2000);
  };

  const handlePaymentComplete = () => {
    if (!selectedSlot) return;
    const amount = calculateBill(selectedSlot);
    const now = Date.now();
    const durationMs = now - (selectedSlot.occupiedAt || now);
    const durationHours = Math.max(1, Math.ceil(durationMs / (1000 * 60 * 60)));

    const newTicket: Ticket = {
      slotId: selectedSlot.id,
      slotLabel: selectedSlot.label,
      vehicleNumber: selectedSlot.vehicleNumber || 'Unknown',
      entryTime: selectedSlot.occupiedAt || now,
      exitTime: now,
      durationHours: durationHours,
      amount: amount
    };
    setTicket(newTicket);
    addTicket(newTicket);
    checkOut(selectedSlot.id);
    setShowPaymentModal(false);
    setShowGatePass(true);
  };

  const handleViewReceipt = (historyTicket: Ticket) => {
    setTicket(historyTicket);
    setShowGatePass(true);
  };

  // Helper to determine if the displayed ticket is old (history) or fresh
  const isHistoricalTicket = (t: Ticket | null) => {
    if (!t) return false;
    // If ticket is more than 5 minutes old, treat as historical
    return (Date.now() - t.exitTime) > 5 * 60 * 1000;
  };

  return (
    <div className="space-y-6 pb-20 relative">
      {/* POLICY BANNER */}
      <div className="bg-yellow-50 border-l-4 border-yellow-500 p-4 rounded-r-lg shadow-sm flex items-start gap-3">
        <AlertTriangle className="w-6 h-6 text-yellow-600 flex-shrink-0 mt-0.5" />
        <div className="text-sm text-yellow-800">
           <h4 className="font-bold mb-1">⚠️ Parking Policy: React on time!</h4>
           <p className="mb-1">If you don't check-in within 15 mins (approx 1 min demo time), the slot becomes available for another person.</p>
           <ul className="list-disc pl-4 space-y-1 text-xs">
             <li><strong>Late Arrival:</strong> Booking cancelled automatically. Money refunded with <span className="font-bold text-red-600">10% deduction</span>.</li>
             <li><strong>Manual Cancellation:</strong> Cancel anytime before expiry for a <span className="font-bold text-green-600">100% full refund</span>.</li>
           </ul>
        </div>
      </div>
      
      {/* PAYMENT SUCCESS ANIMATION OVERLAY */}
      {showPaymentSuccessAnim && (
         <div className="fixed inset-0 z-[200] bg-white flex flex-col items-center justify-center animate-fadeIn">
            <div className="w-full relative h-40 overflow-hidden">
               {/* Car Animation reused from loading screen */}
               <div className="absolute top-10 left-0 w-full animate-drive">
                   <svg viewBox="0 0 200 120" className="w-48 h-32 drop-shadow-xl">
                      <g className="animate-bounce">
                        <path d="M20,60 L180,60 L170,90 L30,90 Z" fill="#22c55e" /> {/* Chassis Green */}
                        <path d="M35,60 L60,25 L140,25 L165,60 Z" fill="#4ade80" /> {/* Cabin */}
                        <path d="M40,60 L160,60 L160,50 Q160,25 135,25 L65,25 Q40,25 40,50 Z" fill="#eff6ff" opacity="0.5" />
                        <rect x="25" y="65" width="10" height="5" fill="#fcd34d" rx="2" />
                        <rect x="165" y="65" width="5" height="5" fill="#ef4444" rx="1" />
                        <g className="animate-spin-wheel" style={{ transformBox: 'fill-box' }}>
                          <circle cx="50" cy="90" r="16" fill="#1e293b" />
                          <circle cx="50" cy="90" r="8" fill="#94a3b8" />
                        </g>
                        <g className="animate-spin-wheel" style={{ transformBox: 'fill-box' }}>
                          <circle cx="150" cy="90" r="16" fill="#1e293b" />
                          <circle cx="150" cy="90" r="8" fill="#94a3b8" />
                        </g>
                      </g>
                    </svg>
                    <div className="absolute top-2 -right-12 space-y-2 opacity-0 animate-wind">
                      <div className="w-12 h-1 bg-green-200 rounded-full"></div>
                    </div>
               </div>
            </div>
            <div className="mt-8 text-center animate-scaleUp">
               <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4 text-green-600">
                  <Check className="w-10 h-10" />
               </div>
               <h2 className="text-3xl font-bold text-slate-800">Payment Successful!</h2>
               <p className="text-slate-500 mt-2">Booking your slot now...</p>
            </div>
         </div>
      )}

      {/* Edit Profile Modal */}
      {showEditProfileModal && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/50 p-4">
            <div className="bg-white rounded-2xl shadow-xl w-full max-w-md p-6 animate-scaleUp">
                <div className="flex justify-between items-center mb-4">
                    <h3 className="text-xl font-bold text-slate-800">Edit Profile</h3>
                    <button onClick={() => setShowEditProfileModal(false)} className="text-slate-400 hover:text-slate-600">✕</button>
                </div>
                <form onSubmit={handleUpdateProfile} className="space-y-4">
                    <div>
                        <label className="block text-sm font-medium text-slate-700 mb-1">Full Name</label>
                        <input type="text" value={regName} onChange={e => setRegName(e.target.value)} className="w-full p-3 border border-slate-300 rounded-lg" />
                    </div>
                    <div>
                        <label className="block text-sm font-medium text-slate-700 mb-1">Phone Number</label>
                        <input type="tel" value={regPhone} onChange={e => setRegPhone(e.target.value)} className="w-full p-3 border border-slate-300 rounded-lg" />
                    </div>
                    <div>
                        <label className="block text-sm font-medium text-slate-700 mb-1">Vehicle Number</label>
                        <input type="text" value={regVehicle} onChange={e => setRegVehicle(e.target.value.toUpperCase())} className="w-full p-3 border border-slate-300 rounded-lg uppercase" />
                    </div>
                    <button type="submit" className="w-full bg-blue-600 hover:bg-blue-700 text-white font-bold py-3 rounded-xl mt-4">Save Changes</button>
                </form>
            </div>
        </div>
      )}

      {/* Registration Modal (Initial) */}
      {showRegistrationModal && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-900 p-4">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md overflow-hidden animate-scaleUp">
            <div className="bg-blue-600 p-6 text-white text-center">
              <div className="w-16 h-16 bg-white/20 rounded-full flex items-center justify-center mx-auto mb-4">
                <Car className="w-8 h-8 text-white" />
              </div>
              <h2 className="text-2xl font-bold">One-Time Registration</h2>
              <p className="text-blue-100 text-sm mt-1">Enter your details to proceed.</p>
            </div>
            
            <div className="p-6">
              <form onSubmit={handleRegistration} className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Full Name</label>
                  <input type="text" required value={regName} onChange={e => setRegName(e.target.value)} className="w-full p-3 border border-slate-300 rounded-lg outline-none" placeholder="John Doe" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Phone Number</label>
                  <input type="tel" required value={regPhone} onChange={e => setRegPhone(e.target.value)} className="w-full p-3 border border-slate-300 rounded-lg outline-none" placeholder="+91 98765 43210" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Vehicle Number Plate</label>
                  <input type="text" required value={regVehicle} onChange={e => setRegVehicle(e.target.value.toUpperCase())} className="w-full p-3 border border-slate-300 rounded-lg outline-none uppercase" placeholder="TN-01-AB-1234" />
                </div>
                <button type="submit" className="w-full bg-blue-600 hover:bg-blue-700 text-white font-bold py-3 rounded-xl shadow-lg mt-4">
                  Register & Continue
                </button>
              </form>
            </div>
          </div>
        </div>
      )}

      {/* QR Scanner Overlay */}
      {showScanner && <QRScanner onScan={handleQRScan} onClose={() => setShowScanner(false)} title="Pay to Park" />}

      {/* Header Stats */}
      <div className="bg-gradient-to-r from-blue-600 to-indigo-700 rounded-2xl p-6 text-white shadow-lg">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex-1">
             <div className="flex items-center gap-2 mb-2">
                <h1 className="text-2xl font-bold">Hello, {userProfile?.name || 'Driver'}</h1>
                <button onClick={() => setShowEditProfileModal(true)} className="p-1.5 bg-white/20 hover:bg-white/30 rounded-lg transition-colors"><Edit2 className="w-4 h-4 text-white" /></button>
                <div className="px-2 py-0.5 bg-white/20 rounded text-xs">Verified</div>
             </div>
            <p className="text-blue-100 text-sm">Vehicle: {userProfile?.vehicleNumber}</p>
            <div className="flex gap-2 mt-3 items-center flex-wrap">
              <button onClick={() => setShowHistoryModal(true)} className="flex items-center gap-2 bg-white/20 hover:bg-white/30 px-3 py-1.5 rounded-lg text-sm font-medium transition-colors backdrop-blur-md w-fit">
                  <History className="w-4 h-4" /> <span>My History</span>
                </button>
                {activeBooking && (
                  <div className="flex items-center gap-2 bg-yellow-400/10 p-1 rounded-lg border border-yellow-400/30 ml-2">
                     <div className="flex flex-col items-end px-2">
                       <span className="text-[10px] text-yellow-200 uppercase font-bold tracking-wider leading-tight">Auto-Release In</span>
                       <span className="font-mono text-lg font-bold text-yellow-300 leading-tight animate-pulse">{timeLeft}</span>
                     </div>
                     <button onClick={() => { setSelectedSlot(activeBooking); setShowEntryPass(true); }} className="flex items-center gap-2 bg-yellow-400 hover:bg-yellow-500 text-yellow-900 px-3 py-1.5 rounded-lg text-sm font-bold transition-colors shadow-sm">
                        <QrCode className="w-4 h-4" /> <span>Entry Pass</span>
                      </button>
                      <button onClick={handleCancelBooking} className="flex items-center gap-2 bg-red-500 hover:bg-red-600 text-white px-3 py-1.5 rounded-lg text-sm font-bold transition-colors shadow-sm">
                        <XCircle className="w-4 h-4" /> <span>Cancel</span>
                      </button>
                  </div>
                )}
            </div>
          </div>
          <div className="flex items-center gap-4 bg-white/10 p-3 rounded-xl backdrop-blur-sm self-start md:self-auto">
            <div className="text-center px-2">
              <div className="text-2xl font-bold text-green-300">{availableCount}</div>
              <div className="text-xs text-blue-100 uppercase tracking-wide">Available</div>
            </div>
            <div className="h-8 w-px bg-white/20"></div>
            <div className="text-center px-2">
              <div className="text-2xl font-bold text-yellow-300">{slots.length - availableCount}</div>
              <div className="text-xs text-blue-100 uppercase tracking-wide">Occupied</div>
            </div>
          </div>
        </div>
      </div>

      {/* Search and Map Section */}
      <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-4">
        <h3 className="text-lg font-bold text-slate-800 mb-4 flex items-center gap-2"><MapIcon className="w-5 h-5 text-blue-600" /> Find Parking</h3>
        <div className="flex flex-col md:flex-row gap-4 justify-between items-center mb-4">
          <div className="w-full md:w-auto flex-grow relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
            <input type="text" placeholder="Search (Dadar, Bandra, Andheri...)" value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} className="w-full pl-10 pr-4 py-2 border border-slate-200 rounded-xl outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100 transition-all" />
          </div>
          <div className="flex bg-slate-100 p-1 rounded-lg">
            <button onClick={() => setViewMode('list')} className={`px-3 py-1.5 rounded-md flex items-center gap-2 text-sm font-medium transition-colors ${viewMode === 'list' ? 'bg-white text-blue-600 shadow-sm' : 'text-slate-500'}`}><List className="w-4 h-4" /> List</button>
            <button onClick={() => setViewMode('radar')} className={`px-3 py-1.5 rounded-md flex items-center gap-2 text-sm font-medium transition-colors ${viewMode === 'radar' ? 'bg-white text-blue-600 shadow-sm' : 'text-slate-500'}`}><MapIcon className="w-4 h-4" /> Map</button>
          </div>
        </div>

        {viewMode === 'list' ? (
          <div className="space-y-3">
             <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">Nearby Options</h3>
             {filteredNearbySpots.length === 0 ? <div className="text-center py-8 text-slate-400">No parking spots found matching your search.</div> : filteredNearbySpots.map(spot => (
                 <div key={spot.id} className="flex items-center justify-between p-3 rounded-xl border border-slate-100 hover:border-blue-200 hover:bg-blue-50/50 transition-colors group">
                    <div className="flex items-center gap-3">
                      <div className={`w-10 h-10 rounded-lg flex items-center justify-center ${spot.availableSpots > 0 ? 'bg-blue-100 text-blue-600' : 'bg-red-100 text-red-500'}`}><MapPin className="w-5 h-5" /></div>
                      <div>
                        <div className="font-bold text-slate-800">{spot.name}</div>
                        <div className="text-xs text-slate-500">{spot.area} • {spot.distanceKm}km • <span className={spot.availableSpots > 0 ? 'text-green-600 font-bold' : 'text-red-500 font-bold'}>{spot.availableSpots} spots</span></div>
                      </div>
                    </div>
                    <div className="flex items-center gap-3">
                      <div className="text-right">
                        <div className="font-bold text-slate-800">₹{spot.pricePerHour}<span className="text-xs font-normal text-slate-500">/hr</span></div>
                      </div>
                      <button onClick={() => handleViewOnMap(spot)} className="p-2 bg-slate-100 text-slate-600 rounded-lg hover:bg-blue-100 hover:text-blue-600 transition-colors" title="View on Map">
                        <MapIcon className="w-4 h-4" />
                      </button>
                      <button onClick={() => handleNearbyBookClick(spot)} disabled={spot.availableSpots === 0} className={`p-2 rounded-lg opacity-0 group-hover:opacity-100 transition-opacity ${spot.availableSpots > 0 ? 'bg-blue-600 text-white hover:bg-blue-700' : 'bg-slate-200 text-slate-400 cursor-not-allowed'}`}>
                         <span className="text-xs font-bold px-2">{spot.availableSpots > 0 ? 'Go / Book' : 'Full'}</span>
                      </button>
                      <a href={`https://www.google.com/maps/dir/?api=1&destination=${spot.coordinates?.lat},${spot.coordinates?.lng}`} target="_blank" rel="noopener noreferrer" className="p-2 bg-green-50 text-green-600 rounded-lg hover:bg-green-100 transition-colors" title="Get Directions">
                         <ExternalLink className="w-4 h-4" />
                      </a>
                    </div>
                 </div>
               ))}
          </div>
        ) : (
          <div className="relative w-full aspect-video bg-slate-100 rounded-xl overflow-hidden border border-slate-200 shadow-inner group z-0">
             <div ref={mapContainerRef} id="map" className="w-full h-full z-0"></div>
             <button 
               onClick={handleLocateMe}
               className="absolute top-4 right-4 z-[400] bg-white p-2 rounded-lg shadow-md hover:bg-slate-50 text-slate-700 border border-slate-200"
               title="Locate Me"
             >
               <Crosshair className="w-5 h-5" />
             </button>
          </div>
        )}
      </div>
      
      {/* Slots Grid */}
      <div>
        <h3 className="text-lg font-bold text-slate-800 mb-4 flex items-center gap-2"><div className="w-1 h-6 bg-blue-600 rounded-full"></div> Current Parking Lot</h3>
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
          {slots.map((slot) => <SlotCard key={slot.id} slot={slot} onClick={() => handleSlotClick(slot)} />)}
        </div>
      </div>

      {/* Recent Activity Section */}
      <div className="bg-white rounded-2xl p-6 shadow-sm border border-slate-100">
         <h3 className="text-lg font-bold text-slate-800 mb-4 flex items-center gap-2"><Clock className="w-5 h-5 text-slate-400" /> Recent Activity</h3>
         <div className="space-y-4">
            {tickets.length === 0 ? <div className="text-center py-6 text-slate-400 text-sm">No parking history yet.</div> : tickets.slice(0, 3).map((t, idx) => (
                <div key={idx} className="flex items-center justify-between p-3 bg-slate-50 rounded-lg border border-slate-100 hover:shadow-sm transition-shadow">
                   <div className="flex items-center gap-3">
                      <div className="p-2 bg-green-100 text-green-600 rounded-full"><CheckCircle className="w-4 h-4" /></div>
                      <div>
                        <div className="font-bold text-slate-800">{t.slotLabel}</div>
                        <div className="text-xs text-slate-500">{new Date(t.exitTime).toLocaleDateString()} • {new Date(t.exitTime).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}</div>
                      </div>
                   </div>
                   <div className="flex items-center gap-3">
                     <div className="text-right">
                       <div className="font-bold text-slate-800">₹{t.amount}</div>
                       <div className="text-xs text-slate-500">{t.durationHours} hr</div>
                     </div>
                     <button onClick={() => handleViewReceipt(t)} className="p-2 bg-slate-100 text-slate-600 rounded-full hover:bg-blue-100 hover:text-blue-600 transition-colors" title="View Receipt">
                       <Receipt className="w-4 h-4" />
                     </button>
                   </div>
                </div>
              ))}
            {tickets.length > 3 && <button onClick={() => setShowHistoryModal(true)} className="w-full text-center text-sm text-blue-600 font-medium hover:text-blue-700 py-2">View All History</button>}
         </div>
      </div>

      {/* ENTRY PASS MODAL (Digital Ticket) */}
      {showEntryPass && selectedSlot && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-yellow-500/90 p-4 animate-fadeIn backdrop-blur-sm">
           <div className="bg-white rounded-3xl w-full max-w-sm overflow-hidden shadow-2xl animate-scaleUp relative">
              <div className="bg-slate-900 p-6 text-white text-center relative pb-8">
                <h2 className="text-2xl font-bold tracking-wider mb-1 text-yellow-400">ENTRY PASS</h2>
                <p className="text-slate-400 text-xs uppercase tracking-widest">Show this at the gate</p>
                <div className="absolute -bottom-3 left-0 w-full h-6 bg-white rounded-t-3xl"></div>
              </div>
              <div className="px-6 pt-2 pb-8 text-center flex flex-col items-center">
                 <div className="mb-4">
                   <p className="text-slate-400 text-xs uppercase font-bold">Assigned Slot</p>
                   <p className="text-4xl font-black text-slate-800">{selectedSlot.label}</p>
                 </div>
                 <div className="bg-white p-2 rounded-xl border-2 border-dashed border-slate-300 mb-4">
                    <img src={`https://api.qrserver.com/v1/create-qr-code/?size=180x180&data=${encodeURIComponent(JSON.stringify({ action: 'ENTRY', slotId: selectedSlot.id, vehicle: selectedSlot.vehicleNumber }))}`} alt="Entry QR" className="w-40 h-40" />
                 </div>
                 {timeLeft && (
                   <div className="flex items-center gap-2 bg-red-50 text-red-600 px-4 py-2 rounded-full font-bold animate-pulse mb-4 border border-red-200">
                     <Timer className="w-5 h-5" /> <span>Check-in within: {timeLeft}</span>
                   </div>
                 )}
                 <button onClick={handleDigitalCheckIn} className="w-full flex items-center justify-center gap-2 bg-blue-600 hover:bg-blue-700 text-white font-bold py-3 rounded-xl mb-3 shadow-lg shadow-blue-500/30">
                    <Wifi className="w-5 h-5" /> <span>I'm at the Gate (Verify via WiFi)</span>
                 </button>
                 
                 {/* Cancel Booking inside Modal */}
                 <button onClick={handleCancelBooking} className="w-full flex items-center justify-center gap-2 bg-white border border-red-500 text-red-600 hover:bg-red-50 font-bold py-3 rounded-xl mb-3">
                    <XCircle className="w-5 h-5" /> <span>Cancel Booking (100% Refund)</span>
                 </button>

                 <p className="text-xs text-slate-500 max-w-xs">Use the button above if gate scanner is offline. <br/> <span className="font-bold text-red-500">Booking expires in 15 mins.</span></p>
                 <button onClick={() => setShowEntryPass(false)} className="mt-4 w-full bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold py-3 rounded-xl transition-colors">Close Pass</button>
              </div>
           </div>
        </div>
      )}

      {/* Pay-And-Book Modal */}
      {showBookingModal && selectedSlot && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 animate-fadeIn backdrop-blur-sm">
          <div className="bg-white rounded-2xl w-full max-w-sm overflow-hidden shadow-2xl animate-scaleUp">
            {/* Header */}
            <div className="bg-slate-900 text-white p-4 flex justify-between items-center">
               <h3 className="text-lg font-bold">Booking Slot {selectedSlot.label}</h3>
               <button onClick={() => setShowBookingModal(false)} className="text-slate-400 hover:text-white">✕</button>
            </div>
            
            <div className="p-6 space-y-5">
               {/* User Info */}
               <div className="flex justify-between items-center text-sm border-b border-slate-100 pb-3">
                 <div>
                    <span className="text-slate-500 block text-xs uppercase">Vehicle</span>
                    <span className="font-bold font-mono text-slate-800">{vehicleNumber || userProfile?.vehicleNumber}</span>
                 </div>
                 <div className="text-right">
                    <span className="text-slate-500 block text-xs uppercase">Fee</span>
                    <span className="font-bold text-blue-600 text-lg">₹50</span>
                 </div>
               </div>

               {/* Schedule (Optional) */}
               <div>
                 <label className="block text-xs font-bold text-slate-400 uppercase mb-1">Schedule (Optional)</label>
                 <input type="datetime-local" value={scheduledTime} onChange={(e) => setScheduledTime(e.target.value)} className="w-full p-2 bg-slate-50 border border-slate-200 rounded-lg text-sm" />
               </div>

               {/* PAYMENT QR CODE (Generated) */}
               <div className="flex flex-col items-center justify-center bg-blue-50 p-4 rounded-xl border-2 border-dashed border-blue-200">
                  <span className="text-xs font-bold text-blue-600 uppercase mb-2">Scan with Any UPI App</span>
                  <img src={`https://api.qrserver.com/v1/create-qr-code/?size=160x160&data=${encodeURIComponent(`upi://pay?pa=ee088834@okicici&pn=SmartPark&am=50&tn=Slot ${selectedSlot.label} ${vehicleNumber} Booking`)}`} alt="Payment QR" className="w-40 h-40 rounded-lg mix-blend-multiply" />
                  <span className="text-xs text-slate-500 mt-2 font-medium">₹50 • Slot {selectedSlot.label}</span>
               </div>

               <div className="text-center text-xs text-red-500 font-medium">⚠️ Refundable 100% if cancelled before expiry.</div>

               {/* Action Buttons */}
               <button onClick={handleBook} disabled={!vehicleNumber.trim() || isProcessingPayment} className="w-full bg-green-600 hover:bg-green-700 text-white font-bold py-3 rounded-xl shadow-lg shadow-green-600/20 flex items-center justify-center gap-2 transition-all">
                  {isProcessingPayment ? <Loader2 className="w-5 h-5 animate-spin" /> : (
                    <>
                      <CheckCircle className="w-5 h-5" /> 
                      <span>I Have Paid (Confirm)</span>
                    </>
                  )}
               </button>
            </div>
          </div>
        </div>
      )}

      {/* Booking Modal (Nearby Spot) */}
      {showNearbyBookingModal && bookingNearbySpot && (
        <div className="fixed inset-0 z-50 flex items-end md:items-center justify-center bg-black/50 p-4 animate-fadeIn">
          <div className="bg-white rounded-t-2xl md:rounded-2xl w-full max-w-sm p-6 animate-slideDown shadow-2xl">
            <div className="flex justify-between items-center mb-6"><h3 className="text-xl font-bold text-slate-800">Book Nearby Spot</h3><button onClick={() => setShowNearbyBookingModal(false)} className="text-slate-400 hover:text-slate-600">✕</button></div>
            <div className="space-y-4">
               <div className="text-center mb-4"><div className="text-lg font-bold text-slate-800">{bookingNearbySpot.name}</div><div className="text-sm text-slate-500">{bookingNearbySpot.area} • {bookingNearbySpot.distanceKm} km away</div></div>
              <div className="bg-green-50 p-4 rounded-xl flex justify-between items-center"><div><p className="text-xs text-green-700 uppercase font-bold">Rate</p><p className="text-lg font-bold text-green-700">₹{bookingNearbySpot.pricePerHour} <span className="text-sm font-normal text-green-500">/hr</span></p></div><div><p className="text-xs text-green-700 uppercase font-bold">Available</p><p className="text-lg font-bold text-green-700">{bookingNearbySpot.availableSpots}</p></div></div>
              <div><label className="block text-sm font-medium text-slate-700 mb-2">Vehicle Number</label><input type="text" value={vehicleNumber} onChange={(e) => setVehicleNumber(e.target.value.toUpperCase())} placeholder="TN-01-AB-1234" className="w-full p-3 border border-slate-300 rounded-xl outline-none uppercase font-mono tracking-wide" /></div>
              <div className="relative"><div className="absolute inset-0 flex items-center"><div className="w-full border-t border-slate-200"></div></div><div className="relative flex justify-center text-xs"><span className="px-2 bg-white text-slate-400">Payment Options</span></div></div>
              <div className="flex gap-2">
                 <button onClick={() => openPaymentScanner('nearby')} className="flex-1 bg-slate-900 text-white py-3 rounded-xl flex items-center justify-center gap-2 hover:bg-black transition-colors"><QrCode className="w-4 h-4" /> Scan to Pay</button>
                 <button onClick={confirmNearbyBooking} disabled={!vehicleNumber.trim() || isProcessingPayment} className="flex-1 bg-blue-600 hover:bg-blue-700 text-white font-bold py-3 rounded-xl transition-all shadow-lg shadow-blue-600/30 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center">
                  {isProcessingPayment ? <Loader2 className="w-5 h-5 animate-spin" /> : 'Pay Now'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Radar Detail Modal */}
      {showNearbyModal && selectedNearbySpot && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4" style={{zIndex: 1000}}>
           <div className="bg-white rounded-2xl p-6 w-full max-w-sm animate-scaleUp">
              <h3 className="text-xl font-bold mb-1">{selectedNearbySpot.name}</h3>
              <p className="text-slate-500 mb-4 text-sm">{selectedNearbySpot.distanceKm} km away</p>
              <div className="grid grid-cols-2 gap-3 mb-6">
                <div className="bg-slate-50 p-3 rounded-lg text-center"><div className="text-xs text-slate-400 uppercase">Available</div><div className={`font-bold text-xl ${selectedNearbySpot.availableSpots > 0 ? 'text-green-600' : 'text-red-500'}`}>{selectedNearbySpot.availableSpots}</div></div>
                <div className="bg-slate-50 p-3 rounded-lg text-center"><div className="text-xs text-slate-400 uppercase">Price</div><div className="font-bold text-xl">₹{selectedNearbySpot.pricePerHour}/hr</div></div>
              </div>
              <div className="flex gap-3"><button onClick={() => setShowNearbyModal(false)} className="flex-1 py-3 border border-slate-200 rounded-xl text-slate-600 font-medium hover:bg-slate-50">Close</button><button onClick={() => handleNearbyBookClick(selectedNearbySpot)} disabled={selectedNearbySpot.availableSpots === 0} className={`flex-1 py-3 text-white rounded-xl font-bold shadow-lg ${selectedNearbySpot.availableSpots > 0 ? 'bg-blue-600 hover:bg-blue-700' : 'bg-slate-300 cursor-not-allowed'}`}>{selectedNearbySpot.availableSpots > 0 ? 'Book Slot' : 'Full'}</button></div>
           </div>
        </div>
      )}

      {/* Payment / Bill Modal */}
      {showPaymentModal && selectedSlot && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 animate-fadeIn backdrop-blur-sm">
          <div className="bg-white rounded-2xl w-full max-w-sm overflow-hidden animate-scaleUp shadow-2xl overflow-y-auto max-h-[90vh]">
            <div className="bg-slate-900 text-white p-6"><h3 className="text-lg font-bold flex items-center gap-2"><Receipt className="w-5 h-5" /> Parking Bill</h3><p className="text-slate-400 text-sm mt-1">Slot: {selectedSlot.label}</p></div>
            <div className="p-6 space-y-6">
              <div className="flex justify-between items-end border-b border-slate-100 pb-4"><div className="text-slate-500 text-sm">Total Duration</div><div className="text-xl font-bold text-slate-800">{selectedSlot.occupiedAt ? calculateBill(selectedSlot)/50 : 0} hrs</div></div>
              <div className="flex justify-between items-end"><div className="text-slate-500 text-sm">Total Amount</div><div className="text-3xl font-bold text-blue-600">₹{calculateBill(selectedSlot)}</div></div>
              
              {/* NEW: Scan to Pay (Payment App) */}
              <div className="flex flex-col items-center justify-center bg-blue-50 p-4 rounded-xl border-2 border-dashed border-blue-200">
                  <span className="text-xs font-bold text-blue-600 uppercase mb-2">Scan to Pay (UPI)</span>
                  <img src={`https://api.qrserver.com/v1/create-qr-code/?size=160x160&data=${encodeURIComponent(`upi://pay?pa=ee088834@okicici&pn=SmartPark&am=${calculateBill(selectedSlot)}&tn=Slot ${selectedSlot.label} ${selectedSlot.vehicleNumber || ''} Bill`)}`} alt="Payment QR" className="w-36 h-36 rounded-lg mix-blend-multiply" />
                  <span className="text-xs text-slate-500 mt-2 font-medium">Use PhonePe, GPay, etc.</span>
              </div>

              <div className="space-y-3">
                <button onClick={() => openPaymentScanner('payment')} className="w-full bg-slate-800 hover:bg-slate-900 text-white font-bold py-3 rounded-xl shadow-lg flex items-center justify-center gap-2 transition-all"><QrCode className="w-5 h-5" /> Camera Scanner</button>
                <div className="relative"><div className="absolute inset-0 flex items-center"><div className="w-full border-t border-slate-200"></div></div><div className="relative flex justify-center text-xs"><span className="px-2 bg-white text-slate-400">Or use Card</span></div></div>
                <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 space-y-3"><div className="flex items-center gap-2 text-sm font-medium text-slate-700 mb-2"><CreditCard className="w-4 h-4" /> Card Details (Mock)</div><input type="text" placeholder="0000 0000 0000 0000" className="w-full p-2 bg-white border border-slate-200 rounded text-sm outline-none focus:border-blue-400" /><div className="flex gap-2"><input type="text" placeholder="MM/YY" className="w-1/2 p-2 bg-white border border-slate-200 rounded text-sm outline-none focus:border-blue-400" /><input type="text" placeholder="CVV" className="w-1/2 p-2 bg-white border border-slate-200 rounded text-sm outline-none focus:border-blue-400" /></div></div>
                <button onClick={() => processMockPayment(false)} disabled={isProcessingPayment} className="w-full bg-green-600 hover:bg-green-700 text-white font-bold py-3 rounded-xl shadow-lg shadow-green-600/20 flex items-center justify-center gap-2">{isProcessingPayment ? <Loader2 className="w-5 h-5 animate-spin" /> : 'Pay & Exit'}</button>
                <div className="grid grid-cols-2 gap-3"><button onClick={() => { setShowPaymentModal(false); setShowExtendModal(true); }} className="w-full bg-blue-50 text-blue-700 font-bold py-3 rounded-xl hover:bg-blue-100 flex items-center justify-center gap-2"><PlusCircle className="w-4 h-4" /> Extend</button><button onClick={() => { setShowPaymentModal(false); setShowReportModal(true); }} className="w-full bg-slate-50 text-slate-600 font-medium py-3 rounded-xl hover:bg-slate-100 text-sm">Report Issue</button></div>
              </div>
            </div>
            <div className="bg-slate-50 px-6 py-3 border-t border-slate-100 text-center"><button onClick={() => setShowPaymentModal(false)} className="text-slate-400 hover:text-slate-600 text-sm">Cancel</button></div>
          </div>
        </div>
      )}

      {/* Extend Modal */}
      {showExtendModal && selectedSlot && (
         <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 animate-fadeIn">
            <div className="bg-white rounded-2xl w-full max-w-sm p-6 animate-scaleUp">
               <h3 className="text-xl font-bold mb-4">Extend Parking</h3><p className="text-slate-500 mb-6 text-sm">Add more time to your current session at {selectedSlot.label}.</p>
               <div className="flex items-center justify-between mb-6 px-4"><button onClick={() => setExtendHours(Math.max(1, extendHours - 1))} className="w-10 h-10 rounded-full bg-slate-100 flex items-center justify-center text-xl font-bold hover:bg-slate-200">-</button><div className="text-center"><div className="text-3xl font-bold text-slate-800">{extendHours} <span className="text-sm font-normal text-slate-500">hr</span></div><div className="text-blue-600 font-bold">₹{extendHours * 50}</div></div><button onClick={() => setExtendHours(extendHours + 1)} className="w-10 h-10 rounded-full bg-slate-100 flex items-center justify-center text-xl font-bold hover:bg-slate-200">+</button></div>
               <div className="flex flex-col items-center justify-center mb-6"><img src={`https://api.qrserver.com/v1/create-qr-code/?size=120x120&data=${encodeURIComponent(`upi://pay?pa=ee088834@okicici&pn=SmartPark&am=${extendHours * 50}&tn=Slot ${selectedSlot.label} ${selectedSlot.vehicleNumber || ''} Extension`)}`} alt="Extension QR" className="w-24 h-24 rounded-lg border border-slate-200 p-1" /><div className="text-xs font-bold text-slate-800 text-center mt-1">Slot: {selectedSlot.label}</div></div>
               <button onClick={() => processMockPayment(true)} disabled={isProcessingPayment} className="w-full bg-blue-600 text-white font-bold py-3 rounded-xl hover:bg-blue-700 flex items-center justify-center gap-2">{isProcessingPayment ? <Loader2 className="w-4 h-4 animate-spin" /> : `Pay ₹${extendHours * 50} & Extend`}</button><button onClick={() => setShowExtendModal(false)} className="w-full text-center mt-4 text-slate-400 text-sm">Cancel</button>
            </div>
         </div>
      )}

      {/* Report Modal */}
      {showReportModal && selectedSlot && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 animate-fadeIn">
          <div className="bg-white rounded-2xl w-full max-w-sm p-6 animate-scaleUp">
            <h3 className="text-xl font-bold text-slate-800 mb-2">Report Incorrect Status</h3><p className="text-slate-500 text-sm mb-6">Is slot <strong>{selectedSlot.label}</strong> actually empty? Upload a photo as proof.</p>
            <div className="border-2 border-dashed border-slate-300 rounded-xl p-8 text-center bg-slate-50 hover:bg-blue-50 hover:border-blue-300 transition-colors cursor-pointer" onClick={() => fileInputRef.current?.click()}>{isUploading ? <Loader2 className="w-10 h-10 text-blue-500 animate-spin mx-auto mb-2" /> : <Upload className="w-10 h-10 text-slate-400 mx-auto mb-2" />}<span className="text-sm text-slate-600 font-medium">Click to Upload Photo</span><input type="file" ref={fileInputRef} className="hidden" accept="image/*" onChange={handleReportUpload} disabled={isUploading} /></div>
            <button onClick={() => setShowReportModal(false)} className="w-full mt-4 text-slate-500 font-medium py-2 hover:text-slate-800">Cancel</button>
          </div>
        </div>
      )}

      {/* Gate Pass / Receipt Modal */}
      {showGatePass && ticket && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-blue-900/90 p-4 animate-fadeIn backdrop-blur-sm">
          <div className="bg-white rounded-3xl w-full max-w-sm overflow-hidden shadow-2xl animate-scaleUp relative">
            <div className="bg-blue-600 p-6 text-white text-center relative pb-8">
               <h2 className="text-2xl font-bold tracking-wider mb-1">{isHistoricalTicket(ticket) ? 'PAID RECEIPT' : 'GATE PASS'}</h2>
               <p className="text-blue-200 text-xs uppercase tracking-widest">SmartPark Official Record</p>
               <div className="absolute -bottom-3 left-0 w-full h-6 bg-white rounded-t-3xl"></div>
            </div>
            <div className="px-6 pt-2 pb-8 text-center space-y-4">
              <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-2"><CheckCircle className="w-10 h-10 text-green-600" /></div>
              <div><p className="text-slate-400 text-xs uppercase font-bold tracking-wide">Vehicle Number</p><p className="text-2xl font-mono font-bold text-slate-800 tracking-wider">{ticket.vehicleNumber}</p></div>
              <div className="grid grid-cols-2 gap-4 border-t border-dashed border-slate-200 pt-4"><div><p className="text-slate-400 text-xs uppercase">Slot</p><p className="font-bold text-slate-700">{ticket.slotLabel}</p></div><div><p className="text-slate-400 text-xs uppercase">Paid</p><p className="font-bold text-green-600 text-xl">₹{ticket.amount}</p></div></div>
              <div className="text-xs text-slate-400 pt-2">
                 {isHistoricalTicket(ticket) ? 'Transaction completed successfully.' : 'Valid for Exit immediately. Show to guard.'}
                 <br/><span className="text-[10px] text-slate-300">{new Date(ticket.exitTime).toLocaleString()}</span>
              </div>
              <button onClick={() => setShowGatePass(false)} className="w-full bg-slate-900 text-white font-bold py-3 rounded-xl hover:bg-black transition-all shadow-lg mt-4">Close Receipt</button>
            </div>
          </div>
        </div>
      )}

      {/* History Modal */}
      {showHistoryModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 animate-fadeIn">
          <div className="bg-white rounded-2xl w-full max-w-md h-[80vh] flex flex-col shadow-2xl animate-slideDown">
            <div className="p-6 border-b border-slate-100 flex justify-between items-center bg-slate-50 rounded-t-2xl"><h3 className="font-bold text-lg text-slate-800 flex items-center gap-2"><History className="w-5 h-5 text-blue-600" /> Parking History</h3><button onClick={() => setShowHistoryModal(false)} className="p-2 hover:bg-slate-200 rounded-full transition-colors">✕</button></div>
            <div className="flex-1 overflow-y-auto p-4 space-y-3">
              {tickets.length === 0 ? <div className="flex flex-col items-center justify-center h-full text-slate-400"><TicketIcon className="w-12 h-12 mb-2 opacity-20" /><p>No tickets found</p></div> : tickets.map((t, i) => (
                  <div key={i} className="flex flex-col bg-white border border-slate-100 rounded-xl p-4 shadow-sm hover:shadow-md transition-shadow">
                    <div className="flex justify-between items-start mb-2">
                       <div className="flex items-center gap-2"><div className="bg-blue-50 p-2 rounded-lg"><Calendar className="w-4 h-4 text-blue-600" /></div><div><div className="font-bold text-slate-800">{new Date(t.exitTime).toLocaleDateString()}</div><div className="text-xs text-slate-500">{new Date(t.entryTime).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})} - {new Date(t.exitTime).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}</div></div></div>
                       <button onClick={() => handleViewReceipt(t)} className="p-2 text-slate-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors" title="View Receipt">
                          <Eye className="w-4 h-4" />
                       </button>
                    </div>
                    <div className="grid grid-cols-3 gap-2 text-sm mt-2 pt-2 border-t border-slate-50"><div><span className="text-slate-400 text-xs block">Vehicle</span><span className="font-mono font-medium">{t.vehicleNumber}</span></div><div><span className="text-slate-400 text-xs block">Duration</span><span className="font-medium">{t.durationHours} hr</span></div><div className="text-right"><span className="text-slate-400 text-xs block">Amount</span><span className="font-bold text-slate-800">₹{t.amount}</span></div></div>
                  </div>
                ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default UserDashboard;