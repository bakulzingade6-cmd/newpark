
export enum SlotStatus {
  AVAILABLE = 'AVAILABLE',
  BOOKED = 'BOOKED', // Reserved by user but not yet parked
  OCCUPIED = 'OCCUPIED', // Car is physically there (detected by cam/sensor)
}

export interface ParkingSlot {
  id: string;
  label: string;
  status: SlotStatus;
  distance: number; // meters from entrance
  bookedAt?: number;
  occupiedAt?: number;
  vehicleNumber?: string;
  extendedHours?: number; // Hours paid for in advance/extension
}

export interface CameraAnalysisResult {
  isOccupied: boolean;
  confidence: number;
  details: string;
}

export interface FaceAnalysisResult {
  hasFace: boolean;
  confidence: number;
}

export interface Report {
  id: string;
  slotId: string;
  slotLabel: string;
  imageUrl: string;
  timestamp: number;
  status: 'pending' | 'resolved' | 'rejected';
}

export interface Ticket {
  slotId: string;
  slotLabel: string;
  vehicleNumber: string;
  entryTime: number;
  exitTime: number;
  durationHours: number;
  amount: number;
}

export type NotificationType = 'success' | 'error' | 'info';

export interface Notification {
  id: string;
  type: NotificationType;
  message: string;
}

export type UserRole = 'admin' | 'customer' | null;

export interface UserProfile {
  name: string;
  phone: string;
  vehicleNumber: string;
  registeredAt: number;
}

export interface NearbyParking {
  id: string;
  name: string;
  distanceKm: number;
  pricePerHour: number;
  availableSpots: number;
  area?: string;
  coordinates?: {
    lat: number;
    lng: number;
  };
}
