"use client";

import { useState, useEffect } from "react";
import { X, Navigation2, Camera, Maximize2, Minimize2, ExternalLink, MapPin, Calendar, User } from "lucide-react";

interface StreetViewProps {
  latitude: number;
  longitude: number;
  onClose: () => void;
  locationName?: string;
}

export default function StreetView({ latitude, longitude, onClose, locationName }: StreetViewProps) {
  const [isFullscreen, setIsFullscreen] = useState(true);
  const [showInfo, setShowInfo] = useState(true);

  // Google Street View - Direct embed URL (works without API key for basic viewing)
  const getStreetViewUrl = () => {
    // This opens a more interactive Street View experience
    return `https://www.google.com/maps/@?api=1&map_action=pano&viewpoint=${latitude},${longitude}&heading=0&pitch=0&fov=80`;
  };

  // Better Google Maps Street View iframe embed
  const getEmbedUrl = () => {
    // Using Google Maps embed with street view layer
    return `https://www.google.com/maps/embed?pb=!4v1234567890!6m8!1m7!1s${encodeURIComponent('streetview')}!2m2!1d${latitude}!2d${longitude}!3f0!4f0!5f0.7`;
  };

  // Open in Google Maps Street View (new tab) - Full experience
  const openInGoogleMaps = () => {
    window.open(
      `https://www.google.com/maps/@${latitude},${longitude},3a,75y,0h,90t/data=!3m6!1e1!3m4!1s0!2e0!7i13312!8i6656`,
      "_blank"
    );
  };

  // Quick view in new tab
  const openQuickView = () => {
    window.open(
      `https://www.google.com/maps?q=${latitude},${longitude}&layer=c&cbll=${latitude},${longitude}`,
      "_blank",
      "width=1200,height=800"
    );
  };

  useEffect(() => {
    // Handle escape key
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        onClose();
      }
    };

    document.addEventListener("keydown", handleEscape);
    return () => document.removeEventListener("keydown", handleEscape);
  }, [onClose]);

  return (
    <div className={`fixed z-[2000] bg-black flex items-center justify-center
      ${isFullscreen ? "inset-0" : "inset-0 p-4"}`}>
      <div className={`bg-black overflow-hidden flex flex-col
        ${isFullscreen ? "w-full h-full" : "w-full max-w-6xl h-[90vh] rounded-xl shadow-2xl"}`}>
        
        {/* Minimal Header - Google Maps Style */}
        <div className="absolute top-0 left-0 right-0 z-10 bg-gradient-to-b from-black/70 to-transparent p-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <button
                onClick={onClose}
                className="p-2 hover:bg-white/20 rounded-full transition-colors text-white"
                title="Close / বন্ধ করুন"
              >
                <X className="w-5 h-5" />
              </button>
              
              <div className="text-white">
                <div className="flex items-center gap-2">
                  <Camera className="w-5 h-5" />
                  <h2 className="text-lg font-semibold">
                    Street View
                  </h2>
                </div>
                {locationName && (
                  <p className="text-sm text-white/80 mt-0.5 flex items-center gap-1">
                    <MapPin className="w-3 h-3" />
                    {locationName}
                  </p>
                )}
              </div>
            </div>
            
            <div className="flex items-center gap-2">
              <button
                onClick={() => setShowInfo(!showInfo)}
                className="px-3 py-1.5 bg-white/20 hover:bg-white/30 rounded-full transition-colors text-white text-sm font-medium"
              >
                {showInfo ? "Hide Info" : "Show Info"}
              </button>
              
              <button
                onClick={() => setIsFullscreen(!isFullscreen)}
                className="p-2 hover:bg-white/20 rounded-full transition-colors text-white"
                title={isFullscreen ? "Exit Fullscreen" : "Fullscreen"}
              >
                {isFullscreen ? (
                  <Minimize2 className="w-5 h-5" />
                ) : (
                  <Maximize2 className="w-5 h-5" />
                )}
              </button>
              
              <button
                onClick={openInGoogleMaps}
                className="px-4 py-2 bg-blue-600 hover:bg-blue-700 rounded-full transition-colors text-white text-sm font-medium flex items-center gap-2"
              >
                <ExternalLink className="w-4 h-4" />
                Open in Google Maps
              </button>
            </div>
          </div>
        </div>

        {/* Street View Container - Full Screen */}
        <div className="flex-1 relative bg-black">
          {/* Primary option: Direct link with button */}
          <div className="absolute inset-0 flex items-center justify-center bg-gradient-to-br from-gray-900 to-black">
            <div className="text-center text-white max-w-2xl px-6">
              <div className="mb-6">
                <Camera className="w-20 h-20 mx-auto mb-4 text-blue-400" />
                <h3 className="text-3xl font-bold mb-3">লাইভ স্ট্রিট ভিউ / Live Street View</h3>
                <p className="text-lg text-gray-300 mb-6">
                  View this location in full 360° interactive Street View
                </p>
                <p className="text-sm text-gray-400 mb-2">
                  Location: {locationName || "Selected Point"}
                </p>
                <p className="text-xs text-gray-500">
                  📍 {latitude.toFixed(6)}, {longitude.toFixed(6)}
                </p>
              </div>

              <div className="space-y-4">
                <button
                  onClick={openInGoogleMaps}
                  className="w-full max-w-md mx-auto bg-blue-600 hover:bg-blue-700 text-white px-8 py-4 rounded-xl text-lg font-semibold transition-all transform hover:scale-105 shadow-2xl flex items-center justify-center gap-3"
                >
                  <Navigation2 className="w-6 h-6" />
                  Launch Street View
                  <ExternalLink className="w-5 h-5" />
                </button>

                <button
                  onClick={openQuickView}
                  className="w-full max-w-md mx-auto bg-white/10 hover:bg-white/20 text-white px-6 py-3 rounded-xl font-medium transition-all flex items-center justify-center gap-2 border border-white/20"
                >
                  <Camera className="w-5 h-5" />
                  Quick View (New Window)
                </button>
              </div>

              <div className="mt-8 pt-6 border-t border-white/10">
                <p className="text-sm text-gray-400 mb-4">Alternative Street View Sources:</p>
                <div className="flex gap-3 justify-center flex-wrap">
                  <a
                    href={`https://www.mapillary.com/app/?lat=${latitude}&lng=${longitude}&z=17&focus=photo`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="px-4 py-2 bg-green-600 hover:bg-green-700 text-white rounded-lg text-sm font-medium transition-colors flex items-center gap-2"
                  >
                    <Camera className="w-4 h-4" />
                    Mapillary
                  </a>
                  
                  <a
                    href={`https://www.openstreetcam.org/map/@${latitude},${longitude},17z`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="px-4 py-2 bg-purple-600 hover:bg-purple-700 text-white rounded-lg text-sm font-medium transition-colors flex items-center gap-2"
                  >
                    <Camera className="w-4 h-4" />
                    OpenStreetCam
                  </a>

                  <a
                    href={`https://www.bing.com/maps?cp=${latitude}~${longitude}&style=x`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="px-4 py-2 bg-orange-600 hover:bg-orange-700 text-white rounded-lg text-sm font-medium transition-colors flex items-center gap-2"
                  >
                    <Camera className="w-4 h-4" />
                    Bing Streetside
                  </a>
                </div>
              </div>
            </div>
          </div>

          {/* Info Panel - Google Maps Style */}
          {showInfo && (
            <div className="absolute bottom-6 left-6 bg-white/95 backdrop-blur-md rounded-xl shadow-2xl p-4 max-w-sm">
              <div className="space-y-3">
                <div className="flex items-start gap-3">
                  <MapPin className="w-5 h-5 text-blue-600 flex-shrink-0 mt-0.5" />
                  <div className="text-sm">
                    <p className="font-semibold text-gray-800 mb-1">Location Details</p>
                    <p className="text-gray-600 text-xs">
                      Coordinates: {latitude.toFixed(6)}, {longitude.toFixed(6)}
                    </p>
                    {locationName && (
                      <p className="text-gray-600 text-xs mt-1">
                        Place: {locationName}
                      </p>
                    )}
                  </div>
                </div>

                <div className="pt-3 border-t border-gray-200">
                  <p className="text-xs text-gray-500 flex items-center gap-1.5">
                    <Calendar className="w-3 h-3" />
                    Street View imagery may vary by location and date
                  </p>
                </div>

                <div className="pt-2">
                  <p className="text-xs text-blue-600 font-medium">
                    💡 Tip: Click "Launch Street View" for full 360° interactive experience
                  </p>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Footer Controls - Google Maps Style */}
        <div className="absolute bottom-0 left-0 right-0 z-10 bg-gradient-to-t from-black/70 to-transparent p-4">
          <div className="flex items-center justify-between text-xs text-white/80">
            <div className="flex items-center gap-6">
              <span className="flex items-center gap-1.5">
                🖱️ Interactive 360° view available
              </span>
              <span className="flex items-center gap-1.5">
                🔍 Zoom & navigate in full version
              </span>
            </div>
            <span className="text-white/60">Press ESC to close / ESC চাপুন বন্ধ করতে</span>
          </div>
        </div>
      </div>
    </div>
  );
}

