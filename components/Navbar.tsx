import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useParking } from '../context/ParkingContext';
import { Car, LogOut, ArrowLeft } from 'lucide-react';

const Navbar: React.FC = () => {
  const { userRole, setUserRole, isAdminLoggedIn, logoutAdmin } = useParking();
  const location = useLocation();

  const handleLogout = () => {
    logoutAdmin();
  };

  const handleBackToRoles = () => {
    setUserRole(null);
  };

  return (
    <nav className="bg-white border-b border-slate-200 sticky top-0 z-40 shadow-sm">
      <div className="container mx-auto px-4 max-w-5xl">
        <div className="flex justify-between items-center h-16">
          <div className="flex items-center space-x-2">
            <div className="bg-blue-600 p-2 rounded-lg shadow-sm">
              <Car className="text-white w-5 h-5" />
            </div>
            <span className="font-bold text-lg tracking-tight text-slate-800">
              SmartPark AI <span className="text-xs font-normal text-slate-500 ml-1">v2.0</span>
            </span>
          </div>
          
          <div className="flex items-center space-x-3">
            {userRole && (
              <button 
                onClick={handleBackToRoles}
                className="text-sm text-slate-500 hover:text-slate-800 font-medium px-3 py-1 rounded-md hover:bg-slate-100 transition-colors"
              >
                Change Role
              </button>
            )}

            {userRole === 'admin' && isAdminLoggedIn && (
               <button
                 onClick={handleLogout}
                 className="flex items-center space-x-1 px-4 py-2 bg-red-50 text-red-600 rounded-full text-sm font-medium hover:bg-red-100 transition-colors"
               >
                 <LogOut className="w-4 h-4" />
                 <span>Exit Admin</span>
               </button>
            )}
            
            {userRole === 'customer' && (
               <div className="px-4 py-1.5 bg-green-50 text-green-700 rounded-full text-xs font-bold uppercase tracking-wider">
                 Customer View
               </div>
            )}
          </div>
        </div>
      </div>
    </nav>
  );
};

export default Navbar;