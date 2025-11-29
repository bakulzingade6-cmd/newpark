import React from 'react';
import { ShieldCheck } from 'lucide-react';

const Logo: React.FC<{ size?: 'sm' | 'lg' }> = ({ size = 'sm' }) => {
  // Using a consistent logo style. In a real app, this would be an <img> tag with the source URL.
  // The user requested the image to be the icon. Since we don't have the file locally, 
  // we will use a Lucide icon styled to look like a premium logo or an <img> if a URL was provided.
  
  return (
    <div className={`flex items-center justify-center ${size === 'lg' ? 'flex-col gap-4' : 'gap-2'}`}>
      <div className={`relative flex items-center justify-center rounded-xl bg-gradient-to-br from-blue-600 to-indigo-700 shadow-lg ${size === 'lg' ? 'w-24 h-24' : 'w-10 h-10'}`}>
         <ShieldCheck className={`text-white ${size === 'lg' ? 'w-12 h-12' : 'w-6 h-6'}`} />
      </div>
      <div className={`font-bold tracking-tight text-slate-800 ${size === 'lg' ? 'text-3xl' : 'text-xl'}`}>
        Park Easy
      </div>
    </div>
  );
};

export default Logo;