import React, { createContext, useContext, useState, ReactNode, useCallback, useEffect } from 'react';
import { ParkingSlot, SlotStatus, Notification, Report, UserRole, Ticket, UserProfile, NearbyParking } from '../types';
import { supabase } from '../services/supabase';
import { getCurrentUser, signOut as authSignOut, AuthUser } from '../services/authService';

interface ParkingContextType {
  slots: ParkingSlot[];
  bookSlot: (slotId: string, vehicleNumber: string) => void;
  checkIn: (slotId: string) => void;
  checkOut: (slotId: string) => void;
  processQRScan: (qrData: string) => Promise<{ success: boolean; message: string; type: 'entry' | 'exit' | 'error' }>;
  updateSlotStatus: (slotId: string, status: SlotStatus) => void;
  resetSlot: (slotId: string) => void;
  extendParking: (slotId: string, hours: number) => void;
  cancelBooking: (slotId: string) => void;
  addSlot: (label: string, distance: number) => Promise<void>;
  deleteSlot: (slotId: string) => Promise<void>;

  notifications: Notification[];
  addNotification: (type: 'success' | 'error' | 'info', message: string) => void;
  removeNotification: (id: string) => void;

  userRole: UserRole;
  setUserRole: (role: UserRole) => void;
  currentUser: AuthUser | null;
  authLoading: boolean;
  signOut: () => Promise<void>;

  reports: Report[];
  submitReport: (slotId: string, imageUrl: string) => void;
  resolveReport: (reportId: string, action: 'accept' | 'reject') => void;

  tickets: Ticket[];
  addTicket: (ticket: Ticket) => void;

  userProfile: UserProfile | null;
  registerUser: (profile: UserProfile) => void;
  updateUserProfile: (profile: Partial<UserProfile>) => void;
  nearbyParkingSpots: NearbyParking[];
}

const ParkingContext = createContext<ParkingContextType | undefined>(undefined);

const BOOKING_FEE = 50;

// Data Mappers
const mapSlot = (data: any): ParkingSlot => ({
  id: data.id,
  label: data.label,
  status: data.status as SlotStatus,
  distance: data.distance,
  bookedAt: data.booked_at ? new Date(data.booked_at).getTime() : undefined,
  occupiedAt: data.occupied_at ? new Date(data.occupied_at).getTime() : undefined,
  vehicleNumber: data.vehicle_number,
  extendedHours: data.extended_hours
});

const mapTicket = (data: any): Ticket => ({
  slotId: data.slot_id,
  slotLabel: data.slot_label,
  vehicleNumber: data.vehicle_number,
  entryTime: new Date(data.entry_time).getTime(),
  exitTime: new Date(data.exit_time).getTime(),
  durationHours: data.duration_hours,
  amount: data.amount
});

const mapReport = (data: any): Report => ({
  id: data.id,
  slotId: data.slot_id,
  slotLabel: data.slot_label,
  imageUrl: data.image_url,
  timestamp: new Date(data.created_at).getTime(),
  status: data.status
});

const mapNearby = (data: any): NearbyParking => ({
  id: data.id,
  name: data.name,
  distanceKm: data.distance_km,
  pricePerHour: data.price_per_hour,
  availableSpots: data.available_spots,
  area: data.area,
  coordinates: {
    lat: data.lat,
    lng: data.lng
  }
});

export const ParkingProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [slots, setSlots] = useState<ParkingSlot[]>([]);
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [userRole, setUserRole] = useState<UserRole>(null);
  const [currentUser, setCurrentUser] = useState<AuthUser | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [reports, setReports] = useState<Report[]>([]);
  const [tickets, setTickets] = useState<Ticket[]>([]);
  const [userProfile, setUserProfile] = useState<UserProfile | null>(null);
  const [nearbyParkingSpots, setNearbyParkingSpots] = useState<NearbyParking[]>([]);

  // Initialize Auth and Fetch Initial Data
  useEffect(() => {
    const initAuth = async () => {
      setAuthLoading(true);
      try {
        // Soft Timeout: If auth takes > 3s, assume logged out so UI can load
        const softTimeout = new Promise<null>((resolve) =>
          setTimeout(() => {
            console.warn('Auth check timed out (soft limit). Defaulting to guest mode.');
            resolve(null);
          }, 3000)
        );

        const user = await Promise.race([
          getCurrentUser(),
          softTimeout
        ]);

        setCurrentUser(user);

        if (user) {
          setUserRole(user.role);
          if (user.profile) {
            setUserProfile({
              name: user.profile.name,
              phone: user.profile.phone,
              vehicleNumber: user.profile.vehicle_number,
              registeredAt: new Date(user.profile.registered_at).getTime()
            });
          }
        }
      } catch (error) {
        console.error('Auth initialization failed:', error);
        // Fallback: assume not logged in
        setCurrentUser(null);
      } finally {
        setAuthLoading(false);
      }
    };

    const fetchData = async () => {
      try {
        const { data: slotsData, error: slotsError } = await supabase.from('slots').select('*').order('label');
        if (slotsError) console.error('Error fetching slots:', slotsError);
        if (slotsData) setSlots(slotsData.map(mapSlot));

        const { data: ticketsData, error: ticketsError } = await supabase.from('tickets').select('*').order('entry_time', { ascending: false });
        if (ticketsError) console.error('Error fetching tickets:', ticketsError);
        if (ticketsData) setTickets(ticketsData.map(mapTicket));

        const { data: reportsData, error: reportsError } = await supabase.from('reports').select('*').order('created_at', { ascending: false });
        if (reportsError) console.error('Error fetching reports:', reportsError);
        if (reportsData) setReports(reportsData.map(mapReport));

        const { data: nearbyData, error: nearbyError } = await supabase.from('nearby_parking').select('*');
        if (nearbyError) console.error('Error fetching nearby parking:', nearbyError);
        if (nearbyData) setNearbyParkingSpots(nearbyData.map(mapNearby));
      } catch (err) {
        console.error('Unexpected error in fetchData:', err);
      }
    };

    initAuth();
    fetchData();

    // Listen for auth changes
    const { data: { subscription } } = supabase.auth.onAuthStateChange(async (event, session) => {
      if (event === 'SIGNED_IN' && session?.user) {
        const user = await getCurrentUser();
        setCurrentUser(user);
        if (user) setUserRole(user.role);
      } else if (event === 'SIGNED_OUT') {
        setCurrentUser(null);
        setUserRole(null);
        setUserProfile(null);
      }
    });

    // Realtime Subscription for slots
    const slotsSubscription = supabase
      .channel('public:slots')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'slots' }, (payload) => {
        if (payload.eventType === 'UPDATE') {
          setSlots((prev) => prev.map((s) => (s.id === payload.new.id ? mapSlot(payload.new) : s)));
        }
      })
      .subscribe();

    return () => {
      subscription.unsubscribe();
      supabase.removeChannel(slotsSubscription);
    };
  }, []);

  const addNotification = useCallback((type: 'success' | 'error' | 'info', message: string) => {
    const id = Math.random().toString(36).substring(7);
    setNotifications((prev) => [...prev, { id, type, message }]);
    setTimeout(() => {
      setNotifications((prev) => prev.filter((n) => n.id !== id));
    }, 5000);
  }, []);

  const removeNotification = (id: string) => {
    setNotifications((prev) => prev.filter((n) => n.id !== id));
  };

  // ------------------------------------------------------------------
  // AUTOMATIC SLOT RELEASE (The 15 Minute Rule)
  // ------------------------------------------------------------------
  useEffect(() => {
    const timer = setInterval(() => {
      const now = Date.now();
      const BOOKING_TIMEOUT = 15 * 60 * 1000; // 15 Minutes

      slots.forEach(async (slot) => {
        if (slot.status === SlotStatus.BOOKED && slot.bookedAt) {
          if (now - slot.bookedAt > BOOKING_TIMEOUT) {
            // 10% Deduction Logic
            const refundAmount = BOOKING_FEE * 0.90;

            addNotification('info', `Time expired for ${slot.label}. Slot released. ₹${refundAmount} refunded.`);

            await supabase.from('slots').update({
              status: SlotStatus.AVAILABLE,
              booked_at: null,
              vehicle_number: null
            }).eq('id', slot.id);
          }
        }
      });
    }, 10000);

    return () => clearInterval(timer);
  }, [slots, addNotification]);


  const registerUser = async (profile: UserProfile) => {
    // This is now handled by authService.signUp
    // Kept for compatibility but should use signUp directly
    setUserProfile(profile);
    addNotification('success', `Welcome, ${profile.name}! Registration complete.`);
  };

  const updateUserProfile = async (updatedData: Partial<UserProfile>) => {
    if (currentUser && userProfile) {
      const newProfile = { ...userProfile, ...updatedData };
      setUserProfile(newProfile);

      // Update in database
      await supabase.from('profiles').update({
        name: newProfile.name,
        phone: newProfile.phone,
        vehicle_number: newProfile.vehicleNumber
      }).eq('user_id', currentUser.id);

      addNotification('success', 'Profile updated successfully.');
    }
  };

  const bookSlot = async (slotId: string, vehicleNumber: string) => {
    const { error } = await supabase.from('slots').update({
      status: SlotStatus.BOOKED,
      booked_at: new Date().toISOString(),
      vehicle_number: vehicleNumber,
      extended_hours: 0
    }).eq('id', slotId);

    if (!error) {
      addNotification('success', `Slot reserved! Check-in within 15 mins.`);
    } else {
      addNotification('error', 'Failed to book slot.');
    }
  };

  const cancelBooking = async (slotId: string) => {
    const slot = slots.find(s => s.id === slotId);
    if (!slot || slot.status !== SlotStatus.BOOKED) return;

    const { error } = await supabase.from('slots').update({
      status: SlotStatus.AVAILABLE,
      booked_at: null,
      vehicle_number: null,
      extended_hours: 0
    }).eq('id', slotId);

    if (!error) {
      addNotification('success', `Booking cancelled for ${slot.label}. Full ₹${BOOKING_FEE} refunded.`);
    }
  };

  const checkIn = async (slotId: string) => {
    const slot = slots.find(s => s.id === slotId);
    if (!slot) return;

    const { error } = await supabase.from('slots').update({
      status: SlotStatus.OCCUPIED,
      occupied_at: new Date().toISOString(),
      booked_at: null
    }).eq('id', slotId);

    if (!error) {
      addNotification('success', `Vehicle Confirmed: ${slot.vehicleNumber || 'Unknown'} in ${slot.label}.`);
    }
  };

  const checkOut = async (slotId: string) => {
    const slot = slots.find(s => s.id === slotId);
    if (!slot) return;

    const { error } = await supabase.from('slots').update({
      status: SlotStatus.AVAILABLE,
      occupied_at: null,
      booked_at: null,
      vehicle_number: null,
      extended_hours: 0
    }).eq('id', slotId);

    if (error) console.error('Error checking out:', error);
  };

  const processQRScan = async (qrData: string): Promise<{ success: boolean; message: string; type: 'entry' | 'exit' | 'error' }> => {
    try {
      const data = JSON.parse(qrData);
      if (!data.slotId || !data.action) return { success: false, message: 'Invalid QR Code Format', type: 'error' };

      // Re-fetch slot to get latest status
      const { data: slotData } = await supabase.from('slots').select('*').eq('id', data.slotId).single();
      const slot = slotData ? mapSlot(slotData) : null;

      if (!slot) return { success: false, message: 'Slot not found', type: 'error' };

      if (data.action === 'ENTRY') {
        if (slot.status !== SlotStatus.BOOKED) {
          if (slot.status === SlotStatus.OCCUPIED && slot.vehicleNumber === data.vehicle) {
            return { success: true, message: 'Vehicle already checked in.', type: 'entry' };
          }
          return { success: false, message: `Slot is ${slot.status}, cannot check-in.`, type: 'error' };
        }
        await checkIn(slot.id);
        return { success: true, message: `Check-in Successful for ${slot.label}`, type: 'entry' };
      }

      if (data.action === 'EXIT') {
        if (slot.status !== SlotStatus.OCCUPIED) return { success: false, message: 'Slot is not occupied.', type: 'error' };

        const now = Date.now();
        const occupiedTime = slot.occupiedAt || now;
        const durationMs = now - occupiedTime;
        const durationHours = Math.max(1, Math.ceil(durationMs / (1000 * 60 * 60)));
        const amount = durationHours * 50;

        const newTicket: any = {
          slot_id: slot.id,
          slot_label: slot.label,
          vehicle_number: slot.vehicleNumber || 'Unknown',
          entry_time: slot.occupiedAt ? new Date(slot.occupiedAt).toISOString() : new Date().toISOString(),
          exit_time: new Date().toISOString(),
          duration_hours: durationHours,
          amount: amount
        };

        await supabase.from('tickets').insert([newTicket]);
        await checkOut(slot.id);

        // Update local tickets state for UI
        const { data: latestTickets } = await supabase.from('tickets').select('*').order('entry_time', { ascending: false });
        if (latestTickets) setTickets(latestTickets.map(mapTicket));

        return { success: true, message: `Exit Confirmed. Bill: ₹${amount}`, type: 'exit' };
      }
      return { success: false, message: 'Unknown Action', type: 'error' };
    } catch (e) {
      return { success: false, message: 'Failed to read QR Data', type: 'error' };
    }
  };

  const updateSlotStatus = async (slotId: string, status: SlotStatus) => {
    const updates: any = { status };
    if (status === SlotStatus.OCCUPIED) updates.occupied_at = new Date().toISOString();
    if (status === SlotStatus.AVAILABLE) {
      updates.booked_at = null;
      updates.occupied_at = null;
    }

    await supabase.from('slots').update(updates).eq('id', slotId);
  };

  const resetSlot = async (slotId: string) => {
    await supabase.from('slots').update({
      status: SlotStatus.AVAILABLE,
      booked_at: null,
      occupied_at: null,
      vehicle_number: null,
      extended_hours: 0
    }).eq('id', slotId);
  };

  const extendParking = async (slotId: string, hours: number) => {
    const slot = slots.find(s => s.id === slotId);
    if (!slot) return;

    await supabase.from('slots').update({
      extended_hours: (slot.extendedHours || 0) + hours
    }).eq('id', slotId);

    addNotification('success', `Parking extended by ${hours} hours.`);
  };

  const handleSignOut = async () => {
    await authSignOut();
    setCurrentUser(null);
    setUserRole(null);
    setUserProfile(null);
    addNotification('info', 'Logged out successfully');
  };

  const submitReport = async (slotId: string, imageUrl: string) => {
    const slot = slots.find(s => s.id === slotId);
    if (!slot) return;

    const { error } = await supabase.from('reports').insert([{
      slot_id: slotId,
      slot_label: slot.label,
      image_url: imageUrl,
      status: 'pending'
    }]);

    if (!error) {
      addNotification('success', 'Report submitted to Admin for review.');
      // Refresh reports
      const { data } = await supabase.from('reports').select('*').order('created_at', { ascending: false });
      if (data) setReports(data.map(mapReport));
    }
  };

  const resolveReport = async (reportId: string, action: 'accept' | 'reject') => {
    const status = action === 'accept' ? 'resolved' : 'rejected';

    await supabase.from('reports').update({ status }).eq('id', reportId);

    if (action === 'accept') {
      const report = reports.find(r => r.id === reportId);
      if (report) {
        await resetSlot(report.slotId);
        addNotification('success', `Report accepted. ${report.slotLabel} is now FREE.`);
      }
    } else {
      addNotification('info', 'Report rejected.');
    }

    // Refresh reports
    const { data } = await supabase.from('reports').select('*').order('created_at', { ascending: false });
    if (data) setReports(data.map(mapReport));
  };

  const addTicket = (ticket: Ticket) => {
    // This is now handled by DB insert in processQRScan, but kept for compatibility if needed
    setTickets((prev) => [ticket, ...prev]);
  };

  const addSlot = async (label: string, distance: number) => {
    const newSlot = {
      id: `slot-${Date.now()}`,
      label,
      distance,
      status: SlotStatus.AVAILABLE,
      booked_at: null,
      occupied_at: null,
      vehicle_number: null,
      extended_hours: 0
    };

    const { error } = await supabase.from('slots').insert([newSlot]);

    if (!error) {
      addNotification('success', `Slot ${label} added successfully!`);
      // Refresh slots
      const { data } = await supabase.from('slots').select('*').order('label');
      if (data) setSlots(data.map(mapSlot));
    } else {
      addNotification('error', 'Failed to add slot.');
    }
  };

  const deleteSlot = async (slotId: string) => {
    const slot = slots.find(s => s.id === slotId);
    if (!slot) return;

    // Prevent deletion if slot is currently in use
    if (slot.status !== SlotStatus.AVAILABLE) {
      addNotification('error', `Cannot delete ${slot.label}. Slot is currently ${slot.status}.`);
      return;
    }

    const { error } = await supabase.from('slots').delete().eq('id', slotId);

    if (!error) {
      addNotification('success', `Slot ${slot.label} deleted successfully!`);
      // Refresh slots
      const { data } = await supabase.from('slots').select('*').order('label');
      if (data) setSlots(data.map(mapSlot));
    } else {
      addNotification('error', 'Failed to delete slot.');
    }
  };

  return (
    <ParkingContext.Provider value={{
      slots, bookSlot, checkIn, checkOut, processQRScan, updateSlotStatus, resetSlot, extendParking, cancelBooking,
      notifications, addNotification, removeNotification,
      userRole, setUserRole, currentUser, authLoading, signOut: handleSignOut,
      reports, submitReport, resolveReport,
      tickets, addTicket,
      userProfile, registerUser, updateUserProfile, nearbyParkingSpots,
      addSlot, deleteSlot
    }}>
      {children}
    </ParkingContext.Provider>
  );
};

export const useParking = () => {
  const context = useContext(ParkingContext);
  if (!context) throw new Error('useParking must be used within a ParkingProvider');
  return context;
};