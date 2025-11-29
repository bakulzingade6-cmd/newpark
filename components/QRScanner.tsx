import React, { useEffect, useRef, useState } from 'react';
import { X, Camera, Zap } from 'lucide-react';

interface QRScannerProps {
  onScan: (data: string) => void;
  onClose: () => void;
  title?: string;
}

declare global {
  interface Window {
    jsQR: any;
  }
}

const QRScanner: React.FC<QRScannerProps> = ({ onScan, onClose, title = "Pay to Park" }) => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [error, setError] = useState<string>('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let animationFrameId: number;
    let stream: MediaStream | null = null;

    const startCamera = async () => {
      try {
        stream = await navigator.mediaDevices.getUserMedia({
            video: { facingMode: 'environment' }
        });
        setLoading(false);
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          videoRef.current.setAttribute('playsinline', 'true');
          await videoRef.current.play();
          requestAnimationFrame(tick);
        }
      } catch (err) {
        console.error("Camera error", err);
        setLoading(false);
        setError("Camera access denied or unavailable. Please ensure you gave permission.");
      }
    };

    const tick = () => {
      if (videoRef.current && videoRef.current.readyState === videoRef.current.HAVE_ENOUGH_DATA) {
        const canvas = canvasRef.current;
        const video = videoRef.current;
        if (canvas) {
           canvas.height = video.videoHeight;
           canvas.width = video.videoWidth;
           const ctx = canvas.getContext('2d');
           if (ctx) {
             ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
             const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
             
             if (window.jsQR) {
                const code = window.jsQR(imageData.data, imageData.width, imageData.height, {
                  inversionAttempts: "dontInvert",
                });
                if (code && code.data) {
                   onScan(code.data);
                   return;
                }
             }
           }
        }
      }
      animationFrameId = requestAnimationFrame(tick);
    };

    startCamera();

    return () => {
      if (stream) {
        stream.getTracks().forEach(track => track.stop());
      }
      cancelAnimationFrame(animationFrameId);
    };
  }, [onScan]);

  return (
    <div className="fixed inset-0 z-[100] bg-black/90 backdrop-blur-md text-white flex flex-col items-center justify-center p-4 animate-fadeIn">
       <button onClick={onClose} className="absolute top-6 right-6 p-2 bg-white/10 rounded-full hover:bg-white/20 transition-colors">
         <X className="w-8 h-8" />
       </button>
       
       <h3 className="text-xl font-bold mb-6 flex items-center gap-2">
         <Camera className="w-6 h-6 text-blue-400" />
         {title}
       </h3>
       
       {error ? (
         <div className="bg-red-500/20 text-red-200 p-4 rounded-xl max-w-sm text-center border border-red-500/50">
            {error}
         </div>
       ) : (
         <div className="relative w-72 h-72 border-2 border-blue-500/50 rounded-3xl overflow-hidden shadow-[0_0_30px_rgba(59,130,246,0.3)] bg-black">
           {loading && (
             <div className="absolute inset-0 flex items-center justify-center">
                <Zap className="w-8 h-8 text-blue-500 animate-pulse" />
             </div>
           )}
           <video ref={videoRef} className="absolute inset-0 w-full h-full object-cover" muted />
           <canvas ref={canvasRef} className="hidden" />
           
           {/* Viewfinder Overlay */}
           <div className="absolute inset-0 border-[40px] border-black/50"></div>
           <div className="absolute top-10 left-10 right-10 bottom-10 border-2 border-white/30 rounded-lg"></div>
           
           {/* Scanning Line Animation */}
           <div className="absolute top-10 left-10 right-10 h-1 bg-blue-500 shadow-[0_0_15px_#3b82f6] animate-scan z-10"></div>
         </div>
       )}
       
       <p className="mt-8 text-slate-400 text-center max-w-xs">
         Scan the QR code at the parking meter or exit gate to pay securely.
       </p>
       
       {/* Simulation button for testing without camera */}
       <button 
         onClick={() => onScan("upi://pay?pa=ee088834@okicici&pn=SmartPark&am=50")}
         className="mt-8 px-4 py-2 bg-slate-800 rounded-lg text-xs text-slate-500 hover:text-white hover:bg-slate-700 transition-colors"
       >
         Simulate Payment Scan (Debug)
       </button>
    </div>
  );
};

export default QRScanner;