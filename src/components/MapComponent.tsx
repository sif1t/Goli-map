'use client';

import { useEffect, useState, useRef } from 'react';
import { MapContainer, TileLayer, Marker, Popup, useMapEvents, useMap, LayersControl, Polyline, Circle } from 'react-leaflet';
import { Icon } from 'leaflet';
import type { LatLngExpression } from 'leaflet';
import { MapPin, AlertTriangle, Droplets, Store, X, Navigation, Satellite, Map as MapIcon, Layers as LayersIcon, Camera, ArrowUp, ArrowUpRight, ArrowRight, ArrowDownRight, ArrowDown, ArrowDownLeft, ArrowLeft, ArrowUpLeft, RotateCw } from 'lucide-react';
import type { Report, ReportType } from '@/lib/database.types';
import GoogleMapSearch from './GoogleMapSearch';
import StreetView from './StreetView';
import 'leaflet/dist/leaflet.css';

// Route step type for turn-by-turn navigation
interface RouteStep {
  instruction: string;
  distance: number; // in meters
  duration: number; // in seconds
  maneuverType: string; // 'turn', 'new name', 'depart', 'arrive', etc.
  maneuverModifier?: string; // 'left', 'right', 'straight', etc.
  name: string; // street name
  location: [number, number]; // [lat, lng]
}

interface MapComponentProps {
  reports: Report[];
  onAddReport: (data: {
    title: string;
    description: string;
    type: ReportType;
    latitude: number;
    longitude: number;
  }) => Promise<{ success: boolean; error?: string }>;
}

// Custom marker icons for different report types
const createCustomIcon = (color: string) => {
  return new Icon({
    iconUrl: `https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-2x-${color}.png`,
    shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-shadow.png',
    iconSize: [25, 41],
    iconAnchor: [12, 41],
    popupAnchor: [1, -34],
    shadowSize: [41, 41],
  });
};

const icons = {
  narrow_lane: createCustomIcon('red'),
  electrical_hazard: createCustomIcon('orange'),
  water_clogging: createCustomIcon('blue'),
  verified_shop: createCustomIcon('green'),
};

// User location icon - Google Maps style blue dot with pulse
const userLocationIcon = new Icon({
  iconUrl: 'data:image/svg+xml;base64,' + btoa(`
    <svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 32 32">
      <!-- Outer pulse ring -->
      <circle cx="16" cy="16" r="14" fill="#4285F4" opacity="0.2"/>
      <!-- Main blue circle -->
      <circle cx="16" cy="16" r="10" fill="#4285F4" stroke="white" stroke-width="3"/>
      <!-- Inner white dot -->
      <circle cx="16" cy="16" r="4" fill="white"/>
    </svg>
  `),
  iconSize: [32, 32],
  iconAnchor: [16, 16],
  popupAnchor: [0, -16],
  className: 'user-location-marker',
});

const reportTypeLabels: Record<ReportType, { label: string; icon: React.ReactElement }> = {
  narrow_lane: { label: 'Narrow Lane', icon: <MapPin className="w-4 h-4" /> },
  electrical_hazard: { label: 'Electrical Hazard', icon: <AlertTriangle className="w-4 h-4" /> },
  water_clogging: { label: 'Water Clogging', icon: <Droplets className="w-4 h-4" /> },
  verified_shop: { label: 'Verified Shop', icon: <Store className="w-4 h-4" /> },
};

function AddReportButton({ onClick }: { onClick: () => void }) {
  return (
    <button
      onClick={onClick}
      className="absolute bottom-20 right-4 z-[1000] bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg shadow-lg font-medium transition-colors"
    >
      + Add Report
    </button>
  );
}

function StreetViewButton({ onClick }: { onClick: () => void }) {
  return (
    <button
      onClick={onClick}
      className="absolute bottom-36 right-4 z-[1000] bg-green-600 hover:bg-green-700 text-white px-4 py-2 rounded-lg shadow-lg font-medium transition-colors flex items-center gap-2"
      title="Street View / রাস্তার দৃশ্য"
    >
      <Camera className="w-4 h-4" />
      Street View
    </button>
  );
}

function MapController({ center, zoom }: { center: LatLngExpression; zoom: number }) {
  const map = useMap();
  
  useEffect(() => {
    map.setView(center, zoom);
  }, [center, zoom, map]);
  
  return null;
}

function RouteViewController({ routePath }: { routePath: LatLngExpression[] | null }) {
  const map = useMap();
  
  useEffect(() => {
    if (routePath && routePath.length > 0) {
      // Fit map to show entire route with some padding
      const bounds = routePath.map(coord => coord as [number, number]);
      map.fitBounds(bounds, { 
        padding: [50, 50],
        maxZoom: 15,
        animate: true,
        duration: 0.5
      });
    }
  }, [routePath, map]);
  
  return null;
}

function MapClickHandler({
  isAddingReport,
  onMapClick,
}: {
  isAddingReport: boolean;
  onMapClick: (lat: number, lng: number) => void;
}) {
  useMapEvents({
    click(e) {
      if (isAddingReport) {
        onMapClick(e.latlng.lat, e.latlng.lng);
      }
    },
  });
  return null;
}

function ReportModal({
  isOpen,
  onClose,
  onSubmit,
  coordinates,
}: {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (data: { title: string; description: string; type: ReportType }) => void;
  coordinates: { lat: number; lng: number } | null;
}) {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [type, setType] = useState<ReportType>('narrow_lane');

  if (!isOpen || !coordinates) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSubmit({ title, description, type });
    setTitle('');
    setDescription('');
    setType('narrow_lane');
  };

  return (
    <div className="fixed inset-0 z-[2000] flex items-center justify-center bg-black bg-opacity-50">
      <div className="bg-white rounded-lg shadow-2xl w-full max-w-md mx-4">
        <div className="flex items-center justify-between p-4 border-b">
          <h2 className="text-xl font-bold text-gray-800">Add New Report</h2>
          <button
            onClick={onClose}
            className="text-gray-500 hover:text-gray-700 transition-colors"
          >
            <X className="w-6 h-6" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-4 space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Title
            </label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              required
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              placeholder="Brief title for the report"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Description
            </label>
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              required
              rows={4}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              placeholder="Provide details about the issue or location"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Report Type
            </label>
            <div className="grid grid-cols-2 gap-2">
              {Object.entries(reportTypeLabels).map(([key, { label, icon }]) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => setType(key as ReportType)}
                  className={`flex items-center gap-2 p-3 rounded-md border-2 transition-all ${
                    type === key
                      ? 'border-blue-600 bg-blue-50 text-blue-700'
                      : 'border-gray-200 hover:border-gray-300'
                  }`}
                >
                  {icon}
                  <span className="text-sm font-medium">{label}</span>
                </button>
              ))}
            </div>
          </div>

          <div className="text-xs text-gray-500">
            Location: {coordinates.lat.toFixed(6)}, {coordinates.lng.toFixed(6)}
          </div>

          <div className="flex gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 px-4 py-2 border border-gray-300 rounded-md text-gray-700 hover:bg-gray-50 transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="flex-1 px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 transition-colors"
            >
              Submit Report
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default function MapComponent({ reports, onAddReport }: MapComponentProps) {
  const [userLocation, setUserLocation] = useState<LatLngExpression>([23.8103, 90.4125]); // Default: Dhaka
  const [mapCenter, setMapCenter] = useState<LatLngExpression>([23.8103, 90.4125]);
  const [mapZoom, setMapZoom] = useState(15);
  const [isAddingReport, setIsAddingReport] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [selectedCoordinates, setSelectedCoordinates] = useState<{ lat: number; lng: number } | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isMounted, setIsMounted] = useState(false);
  const [routePath, setRoutePath] = useState<LatLngExpression[] | null>(null);
  const [routeInfo, setRouteInfo] = useState<{ distance: string; duration: string } | null>(null);
  const [routeStart, setRouteStart] = useState<LatLngExpression | null>(null);
  const [showRouteSuccess, setShowRouteSuccess] = useState(false);
  const [routeEnd, setRouteEnd] = useState<LatLngExpression | null>(null);
  const [showStreetView, setShowStreetView] = useState(false);
  const [streetViewLocation, setStreetViewLocation] = useState<{ lat: number; lng: number; name?: string } | null>(null);
  const [showUserLocation, setShowUserLocation] = useState(false);
  const [locationAccuracy, setLocationAccuracy] = useState<number>(50); // Default accuracy radius in meters
  
  // Live Navigation states
  const [isNavigating, setIsNavigating] = useState(false);
  const [remainingDistance, setRemainingDistance] = useState<number>(0); // in meters
  const [remainingTime, setRemainingTime] = useState<number>(0); // in seconds
  const [distanceTraveled, setDistanceTraveled] = useState<number>(0); // in meters
  const [currentSpeed, setCurrentSpeed] = useState<number>(0); // in km/h
  const [totalRouteDistance, setTotalRouteDistance] = useState<number>(0); // in meters
  const [totalRouteTime, setTotalRouteTime] = useState<number>(0); // in seconds
  const navigationWatchId = useRef<number | null>(null);
  
  // Turn-by-turn navigation states
  const [routeSteps, setRouteSteps] = useState<RouteStep[]>([]);
  const [currentStepIndex, setCurrentStepIndex] = useState<number>(0);
  const [distanceToNextTurn, setDistanceToNextTurn] = useState<number>(0); // in meters

  useEffect(() => {
    // Ensure component is fully mounted before initializing map
    setIsMounted(true);
  }, []);

  useEffect(() => {
    // Get user's current location
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          const newLocation: LatLngExpression = [position.coords.latitude, position.coords.longitude];
          setUserLocation(newLocation);
          setMapCenter(newLocation);
          setShowUserLocation(true);
          // Set accuracy if available
          if (position.coords.accuracy) {
            setLocationAccuracy(position.coords.accuracy);
          }
        },
        (error) => {
          console.error('Error getting location:', error);
          // Keep default Dhaka location - user can search for their location
          // Geolocation requires HTTPS or localhost access
          setShowUserLocation(false);
        },
        {
          enableHighAccuracy: true,
          timeout: 5000,
          maximumAge: 300000 // 5 minutes cache
        }
      );
    }
  }, []);

  const handleLocationSelect = (lat: number, lng: number, zoom: number = 17) => {
    setMapCenter([lat, lng]);
    setMapZoom(zoom);
  };

  const handleDirectionsRequest = async (from: [number, number], to: [number, number]) => {
    try {
      setIsLoading(true);
      
      // Use OSRM (Open Source Routing Machine) for routing
      const response = await fetch(
        `https://router.project-osrm.org/route/v1/driving/${from[1]},${from[0]};${to[1]},${to[0]}?overview=full&geometries=geojson&steps=true`
      );

      if (!response.ok) {
        throw new Error('Routing failed');
      }

      const data = await response.json();

      if (data.code === 'Ok' && data.routes && data.routes.length > 0) {
        const route = data.routes[0];
        
        // Convert coordinates from [lng, lat] to [lat, lng]
        const coordinates: LatLngExpression[] = route.geometry.coordinates.map(
          (coord: [number, number]) => [coord[1], coord[0]] as LatLngExpression
        );

        // Calculate distance and duration
        const distanceKm = (route.distance / 1000).toFixed(1);
        const durationMin = Math.round(route.duration / 60);

        setRoutePath(coordinates);
        setRouteStart(from as LatLngExpression);
        setRouteEnd(to as LatLngExpression);
        setRouteInfo({
          distance: `${distanceKm} কিমি / ${distanceKm} km`,
          duration: `${durationMin} মিনিট / ${durationMin} min`,
        });
        
        // Store total route info for live navigation
        setTotalRouteDistance(route.distance);
        setTotalRouteTime(route.duration);
        setRemainingDistance(route.distance);
        setRemainingTime(route.duration);
        setDistanceTraveled(0);
        
        // Parse turn-by-turn steps from OSRM response
        const steps: RouteStep[] = [];
        if (route.legs && route.legs.length > 0) {
          route.legs.forEach((leg: any) => {
            if (leg.steps && leg.steps.length > 0) {
              leg.steps.forEach((step: any) => {
                const instruction = step.maneuver?.instruction || step.name || 'Continue';
                steps.push({
                  instruction: instruction,
                  distance: step.distance || 0,
                  duration: step.duration || 0,
                  maneuverType: step.maneuver?.type || 'turn',
                  maneuverModifier: step.maneuver?.modifier,
                  name: step.name || 'Unnamed road',
                  location: [step.maneuver?.location[1] || from[0], step.maneuver?.location[0] || from[1]]
                });
              });
            }
          });
        }
        setRouteSteps(steps);
        setCurrentStepIndex(0);
        setDistanceToNextTurn(steps[0]?.distance || 0);

        // Route will be automatically displayed by RouteViewController component
        // Show success notification
        setShowRouteSuccess(true);
        setTimeout(() => setShowRouteSuccess(false), 3000); // Hide after 3 seconds
      } else {
        throw new Error('No route found');
      }
    } catch (error) {
      console.error('Direction error:', error);
      alert('রুট খুঁজে পাওয়া যায়নি / Route not found');
    } finally {
      setIsLoading(false);
    }
  };

  const handleClearRoute = () => {
    setRoutePath(null);
    setRouteInfo(null);
    setRouteStart(null);
    setRouteEnd(null);
    setRouteSteps([]);
    setCurrentStepIndex(0);
    setDistanceToNextTurn(0);
    
    // Stop navigation if active
    if (isNavigating) {
      stopNavigation();
    }
  };
  
  // Get turn icon based on maneuver type
  const getTurnIcon = (maneuverType?: string, modifier?: string) => {
    if (!modifier && !maneuverType) return <ArrowUp className="w-8 h-8" />;
    
    const iconClass = "w-8 h-8";
    
    if (maneuverType === 'arrive') return <MapPin className={iconClass} />;
    if (maneuverType === 'depart') return <Navigation className={iconClass} />;
    if (maneuverType === 'roundabout') return <RotateCw className={iconClass} />;
    
    switch (modifier?.toLowerCase()) {
      case 'straight':
      case 'continue':
        return <ArrowUp className={iconClass} />;
      case 'slight right':
      case 'sharp right':
        return <ArrowUpRight className={iconClass} />;
      case 'right':
        return <ArrowRight className={iconClass} />;
      case 'slight left':
      case 'sharp left':
        return <ArrowUpLeft className={iconClass} />;
      case 'left':
        return <ArrowLeft className={iconClass} />;
      case 'uturn':
        return <ArrowDown className={iconClass} />;
      default:
        return <ArrowUp className={iconClass} />;
    }
  };
  
  // Format distance for display
  const formatDistance = (meters: number): string => {
    if (meters < 1000) {
      return `${Math.round(meters)} m`;
    }
    return `${(meters / 1000).toFixed(1)} km`;
  };

  // Start live navigation
  const startNavigation = () => {
    if (!routePath || !routeEnd) return;
    
    setIsNavigating(true);
    
    // Watch user's position continuously
    if (navigator.geolocation) {
      const watchId = navigator.geolocation.watchPosition(
        (position) => {
          const currentPos: [number, number] = [position.coords.latitude, position.coords.longitude];
          const destination: [number, number] = [routeEnd[0] as number, routeEnd[1] as number];
          
          // Update user location
          setUserLocation(currentPos);
          setMapCenter(currentPos);
          setShowUserLocation(true);
          
          // Calculate remaining distance (straight line to destination)
          const remaining = calculateDistance(currentPos[0], currentPos[1], destination[0], destination[1]);
          setRemainingDistance(remaining);
          
          // Calculate distance traveled
          if (routeStart) {
            const start: [number, number] = [routeStart[0] as number, routeStart[1] as number];
            const traveled = calculateDistance(start[0], start[1], currentPos[0], currentPos[1]);
            setDistanceTraveled(traveled);
          }
          
          // Update current step based on location
          if (routeSteps.length > 0) {
            // Find closest upcoming step
            let closestStepIndex = currentStepIndex;
            let minDistance = Infinity;
            
            for (let i = currentStepIndex; i < routeSteps.length; i++) {
              const step = routeSteps[i];
              const distToStep = calculateDistance(
                currentPos[0], currentPos[1],
                step.location[0], step.location[1]
              );
              
              // If we're within 30m of a step, move to next step
              if (distToStep < 30 && i < routeSteps.length - 1) {
                closestStepIndex = i + 1;
                break;
              }
              
              if (distToStep < minDistance) {
                minDistance = distToStep;
                closestStepIndex = i;
              }
            }
            
            setCurrentStepIndex(closestStepIndex);
            
            // Calculate distance to next turn
            if (closestStepIndex < routeSteps.length) {
              const nextStep = routeSteps[closestStepIndex];
              const distToTurn = calculateDistance(
                currentPos[0], currentPos[1],
                nextStep.location[0], nextStep.location[1]
              );
              setDistanceToNextTurn(distToTurn);
            }
          }
          
          // Estimate remaining time based on current speed or average speed
          const speed = position.coords.speed ? position.coords.speed * 3.6 : 30; // km/h, default 30 if not available
          setCurrentSpeed(Math.round(speed));
          
          if (speed > 0) {
            const remainingTimeInSeconds = (remaining / 1000) / speed * 3600;
            setRemainingTime(remainingTimeInSeconds);
          } else {
            // Use average speed from route
            const avgSpeed = totalRouteDistance > 0 ? (totalRouteDistance / totalRouteTime) * 3.6 : 30;
            const remainingTimeInSeconds = (remaining / 1000) / avgSpeed * 3600;
            setRemainingTime(remainingTimeInSeconds);
          }
          
          // Check if arrived (within 50 meters)
          if (remaining < 50) {
            stopNavigation();
            alert('আপনি গন্তব্যে পৌঁছেছেন! / You have arrived at your destination!');
          }
        },
        (error) => {
          console.error('Navigation tracking error:', error);
        },
        {
          enableHighAccuracy: true,
          timeout: 10000,
          maximumAge: 0
        }
      );
      
      navigationWatchId.current = watchId;
    }
  };

  // Stop navigation
  const stopNavigation = () => {
    setIsNavigating(false);
    if (navigationWatchId.current !== null) {
      navigator.geolocation.clearWatch(navigationWatchId.current);
      navigationWatchId.current = null;
    }
  };

  // Calculate distance between two coordinates (Haversine formula)
  const calculateDistance = (lat1: number, lon1: number, lat2: number, lon2: number): number => {
    const R = 6371e3; // Earth's radius in meters
    const φ1 = lat1 * Math.PI / 180;
    const φ2 = lat2 * Math.PI / 180;
    const Δφ = (lat2 - lat1) * Math.PI / 180;
    const Δλ = (lon2 - lon1) * Math.PI / 180;

    const a = Math.sin(Δφ / 2) * Math.sin(Δφ / 2) +
              Math.cos(φ1) * Math.cos(φ2) *
              Math.sin(Δλ / 2) * Math.sin(Δλ / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));

    return R * c; // Distance in meters
  };

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (navigationWatchId.current !== null) {
        navigator.geolocation.clearWatch(navigationWatchId.current);
      }
    };
  }, []);

  const handleAddReportClick = () => {
    setIsAddingReport(true);
  };

  const handleMapClick = (lat: number, lng: number) => {
    setSelectedCoordinates({ lat, lng });
    setModalOpen(true);
    setIsAddingReport(false);
  };

  const handleModalSubmit = async (data: { title: string; description: string; type: ReportType }) => {
    if (!selectedCoordinates) return;

    setIsLoading(true);
    try {
      const result = await onAddReport({
        ...data,
        latitude: selectedCoordinates.lat,
        longitude: selectedCoordinates.lng,
      });
      
      if (!result.success) {
        throw new Error(result.error || 'Failed to add report');
      }
      
      setModalOpen(false);
      setSelectedCoordinates(null);
    } catch (error) {
      console.error('Error submitting report:', error);
      alert('Failed to submit report. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleModalClose = () => {
    setModalOpen(false);
    setSelectedCoordinates(null);
    setIsAddingReport(false);
  };

  const handleShowStreetView = (lat: number, lng: number, locationName?: string) => {
    setStreetViewLocation({ lat, lng, name: locationName });
    setShowStreetView(true);
  };

  const handleCloseStreetView = () => {
    setShowStreetView(false);
    setStreetViewLocation(null);
  };

  if (!isMounted) {
    return (
      <div className="w-full h-screen flex items-center justify-center bg-gray-100">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-gray-600">Initializing map...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="relative w-full h-screen">
      <MapContainer
        center={userLocation}
        zoom={15}
        className="w-full h-full"
        zoomControl={true}
        scrollWheelZoom={true}
        minZoom={3}
        maxZoom={20}
      >
        <LayersControl position="topright">
          {/* Standard Map View */}
          <LayersControl.BaseLayer checked name="🗺️ Map View">
            <TileLayer
              attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
              url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
              maxZoom={20}
              maxNativeZoom={19}
            />
          </LayersControl.BaseLayer>

          {/* Satellite View - Google Maps Style */}
          <LayersControl.BaseLayer name="🛰️ Satellite">
            <TileLayer
              attribution='&copy; <a href="https://www.esri.com">Esri</a>'
              url="https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}"
              maxZoom={20}
              maxNativeZoom={19}
            />
          </LayersControl.BaseLayer>

          {/* Hybrid View - Satellite with Labels */}
          <LayersControl.BaseLayer name="🌍 Hybrid">\n            <TileLayer
              attribution='&copy; <a href="https://www.esri.com">Esri</a>'
              url="https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}"
              maxZoom={20}
              maxNativeZoom={19}
            />
            <TileLayer
              url="https://{s}.basemaps.cartocdn.com/only-labels/{z}/{x}/{y}.png"
              maxZoom={20}
            />
          </LayersControl.BaseLayer>

          {/* Terrain View */}
          <LayersControl.BaseLayer name="⛰️ Terrain">
            <TileLayer
              attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> &copy; <a href="https://opentopomap.org">OpenTopoMap</a>'
              url="https://{s}.tile.opentopomap.org/{z}/{x}/{y}.png"
              maxZoom={17}
            />
          </LayersControl.BaseLayer>

          {/* Dark Mode - Google Maps Dark Theme */}
          <LayersControl.BaseLayer name="🌙 Dark Mode">
            <TileLayer
              attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
              url="https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}.png"
              maxZoom={20}
            />
          </LayersControl.BaseLayer>

          {/* Detailed Streets - All Alleys Visible */}
          <LayersControl.BaseLayer name="🛣️ Detailed Streets">
            <TileLayer
              attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> &copy; <a href="https://www.hotosm.org/">HOT</a>'
              url="https://{s}.tile.openstreetmap.fr/hot/{z}/{x}/{y}.png"
              maxZoom={20}
              maxNativeZoom={19}
            />
          </LayersControl.BaseLayer>

          {/* Traffic Overlay (if available) */}
          <LayersControl.Overlay name="🚦 Traffic">
            <TileLayer
              url=""
              opacity={0.6}
            />
          </LayersControl.Overlay>
        </LayersControl>

        <MapController center={mapCenter} zoom={mapZoom} />
        <RouteViewController routePath={routePath} />
        <MapClickHandler isAddingReport={isAddingReport} onMapClick={handleMapClick} />

        {/* User Location Indicator - Google Maps Style */}
        {showUserLocation && (
          <>
            {/* Accuracy Circle */}
            <Circle
              center={userLocation}
              radius={locationAccuracy}
              pathOptions={{
                color: '#4285F4',
                fillColor: '#4285F4',
                fillOpacity: 0.1,
                weight: 1,
                opacity: 0.3,
              }}
            />
            
            {/* User Location Marker */}
            <Marker
              position={userLocation}
              icon={userLocationIcon}
              zIndexOffset={1000}
            >
              <Popup>
                <div className="p-2 text-center">
                  <div className="flex items-center justify-center gap-2 mb-2">
                    <Navigation className="w-5 h-5 text-blue-600" />
                    <span className="font-semibold text-sm">
                      আপনার অবস্থান / Your Location
                    </span>
                  </div>
                  <p className="text-xs text-gray-600">
                    Accuracy: ±{Math.round(locationAccuracy)}m
                  </p>
                  <p className="text-xs text-gray-500 mt-1">
                    {(userLocation[0] as number).toFixed(6)}, {(userLocation[1] as number).toFixed(6)}
                  </p>
                </div>
              </Popup>
            </Marker>
          </>
        )}

        {reports.map((report) => {
          // Calculate distance from user to report (if user location available)
          const distanceFromUser = userLocation 
            ? calculateDistance(
                userLocation[0] as number, 
                userLocation[1] as number,
                report.latitude, 
                report.longitude
              )
            : null;
          
          return (
            <Marker
              key={report.id}
              position={[report.latitude, report.longitude]}
              icon={icons[report.type]}
            >
              <Popup>
                <div className="p-2 min-w-[200px]">
                  <div className="flex items-center gap-2 mb-2">
                    {reportTypeLabels[report.type].icon}
                    <span className="font-semibold text-sm">
                      {reportTypeLabels[report.type].label}
                    </span>
                  </div>
                  <h3 className="font-bold text-base mb-1">{report.title}</h3>
                  <p className="text-sm text-gray-600 mb-2">{report.description}</p>
                  
                  {/* Distance from user */}
                  {distanceFromUser !== null && (
                    <div className="flex items-center gap-1 text-xs text-blue-600 mb-2 bg-blue-50 px-2 py-1 rounded">
                      <MapPin className="w-3 h-3" />
                      <span>
                        {distanceFromUser < 1000 
                          ? `${Math.round(distanceFromUser)} m away` 
                          : `${(distanceFromUser / 1000).toFixed(1)} km away`}
                      </span>
                    </div>
                  )}
                  
                  <p className="text-xs text-gray-400 mb-3">
                    📅 {new Date(report.created_at).toLocaleDateString('en-US', { 
                      month: 'short', 
                      day: 'numeric', 
                      year: 'numeric' 
                    })}
                  </p>
                  
                  {/* Get Directions Button */}
                  <button
                    onClick={async () => {
                      try {
                        if (userLocation) {
                          await handleDirectionsRequest(
                            [userLocation[0] as number, userLocation[1] as number],
                            [report.latitude, report.longitude]
                          );
                          // Success - route will be displayed automatically
                        } else {
                          // Get current location first
                          if (navigator.geolocation) {
                            navigator.geolocation.getCurrentPosition(
                              async (position) => {
                                const currentPos: [number, number] = [
                                  position.coords.latitude,
                                  position.coords.longitude
                                ];
                                setUserLocation(currentPos);
                                setMapCenter(currentPos);
                                await handleDirectionsRequest(
                                  currentPos,
                                  [report.latitude, report.longitude]
                                );
                              },
                              (error) => {
                                alert('দিকনির্দেশনা পেতে আপনার লোকেশন চালু করুন / Please enable location to get directions');
                              },
                              {
                                enableHighAccuracy: true,
                                timeout: 10000,
                                maximumAge: 0
                              }
                            );
                          }
                        }
                      } catch (error) {
                        console.error('Error getting directions:', error);
                      }
                    }}
                    disabled={isLoading}
                    className="w-full flex items-center justify-center gap-2 px-3 py-2.5 bg-blue-600 hover:bg-blue-700 disabled:bg-blue-400 disabled:cursor-not-allowed text-white text-sm font-medium rounded-lg transition-all shadow-md hover:shadow-lg"
                  >
                    {isLoading ? (
                      <>
                        <div className="animate-spin rounded-full h-4 w-4 border-2 border-white border-t-transparent"></div>
                        <span>গণনা করা হচ্ছে... / Calculating...</span>
                      </>
                    ) : (
                      <>
                        <Navigation className="w-4 h-4" />
                        <span>দিকনির্দেশনা / Directions</span>
                      </>
                    )}
                  </button>
                </div>
              </Popup>
            </Marker>
          );
        })}

        {/* Route Visualization */}
        {routePath && (
          <>
            {/* Route Line */}
            <Polyline
              positions={routePath}
              pathOptions={{
                color: '#4285F4',
                weight: 5,
                opacity: 0.8,
              }}
            />

            {/* Start Marker */}
            {routeStart && (
              <Marker
                position={routeStart}
                icon={new Icon({
                  iconUrl: 'https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-2x-green.png',
                  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-shadow.png',
                  iconSize: [25, 41],
                  iconAnchor: [12, 41],
                  popupAnchor: [1, -34],
                  shadowSize: [41, 41],
                })}
              >
                <Popup>
                  <div className="text-sm font-semibold">
                    শুরুর স্থান / Starting Point
                  </div>
                </Popup>
              </Marker>
            )}

            {/* End Marker */}
            {routeEnd && (
              <Marker
                position={routeEnd}
                icon={new Icon({
                  iconUrl: 'https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-2x-red.png',
                  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-shadow.png',
                  iconSize: [25, 41],
                  iconAnchor: [12, 41],
                  popupAnchor: [1, -34],
                  shadowSize: [41, 41],
                })}
              >
                <Popup>
                  <div className="text-sm font-semibold">
                    গন্তব্য / Destination
                  </div>
                </Popup>
              </Marker>
            )}
          </>
        )}
      </MapContainer>

      <GoogleMapSearch 
        reports={reports} 
        onLocationSelect={handleLocationSelect}
        onDirectionsRequest={handleDirectionsRequest}
        onStreetView={handleShowStreetView}
      />
      <AddReportButton onClick={handleAddReportClick} />
      <StreetViewButton onClick={() => handleShowStreetView(mapCenter[0] as number, mapCenter[1] as number, "Current View")} />

      {/* Live Navigation Panel - Google Maps Style */}
      {routeInfo && (
        <div className="navigation-panel absolute top-20 left-4 z-[1000] bg-white rounded-xl shadow-2xl overflow-hidden max-w-sm">
          {isNavigating ? (
            // Active Navigation View
            <div className="bg-gradient-to-r from-blue-600 to-blue-700">
              {/* Turn-by-Turn Instruction - Google Maps Style */}
              {routeSteps.length > 0 && currentStepIndex < routeSteps.length && (
                <div className="bg-white border-b-4 border-blue-500 turn-instruction">
                  {/* Current Instruction */}
                  <div className="p-6 pb-4">
                    <div className="flex items-start gap-4">
                      {/* Turn Icon */}
                      <div className="flex-shrink-0 mt-1 text-blue-600 turn-icon-active">
                        {getTurnIcon(
                          routeSteps[currentStepIndex].maneuverType,
                          routeSteps[currentStepIndex].maneuverModifier
                        )}
                      </div>
                      
                      {/* Instruction Details */}
                      <div className="flex-1 min-w-0">
                        {/* Distance to Next Turn - Large */}
                        <div className="text-3xl font-bold text-gray-900 mb-1 distance-changing">
                          {formatDistance(distanceToNextTurn)}
                        </div>
                        
                        {/* Street Name / Instruction */}
                        <div className="text-lg font-semibold text-gray-800 truncate">
                          {routeSteps[currentStepIndex].name}
                        </div>
                        
                        {/* Maneuver Instruction */}
                        {routeSteps[currentStepIndex].instruction && (
                          <div className="text-sm text-gray-600 mt-1">
                            {routeSteps[currentStepIndex].instruction}
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                  
                  {/* Next Turn Preview */}
                  {currentStepIndex + 1 < routeSteps.length && (
                    <div className="px-6 pb-4 pt-2 border-t border-gray-100 next-turn-preview">
                      <div className="flex items-center gap-3 text-gray-600">
                        <div className="text-xs font-medium text-gray-500">THEN</div>
                        <div className="flex-shrink-0 scale-75">
                          {getTurnIcon(
                            routeSteps[currentStepIndex + 1].maneuverType,
                            routeSteps[currentStepIndex + 1].maneuverModifier
                          )}
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="text-sm font-medium text-gray-700 truncate">
                            {routeSteps[currentStepIndex + 1].name}
                          </div>
                          <div className="text-xs text-gray-500">
                            in {formatDistance(routeSteps[currentStepIndex + 1].distance)}
                          </div>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              )}
              
              {/* ETA Header */}
              <div className="p-6 text-white">
                <div className="flex items-end justify-between mb-3">
                  <div>
                    <div className="text-xs text-blue-100 mb-1">পৌঁছানোর সময় / ETA</div>
                    <div className="text-4xl font-bold eta-updating">
                      {Math.floor(remainingTime / 60)} min
                    </div>
                    <div className="text-sm text-blue-100 mt-1">
                      {new Date(Date.now() + remainingTime * 1000).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })}
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="text-2xl font-bold">
                      {(remainingDistance / 1000).toFixed(1)} km
                    </div>
                    <div className="text-xs text-blue-100">remaining</div>
                  </div>
                </div>
                
                {/* Progress Bar */}
                <div className="bg-white/30 rounded-full h-2 mt-3">
                  <div 
                    className="progress-bar-fill bg-white rounded-full h-2"
                    style={{ 
                      width: `${totalRouteDistance > 0 ? (distanceTraveled / totalRouteDistance) * 100 : 0}%` 
                    }}
                  />
                </div>
              </div>
              
              {/* Stats */}
              <div className="bg-white p-4 grid grid-cols-3 gap-3 border-t border-gray-100">
                <div className="text-center">
                  <div className={`text-lg font-bold text-gray-800 ${currentSpeed > 0 ? 'speed-active' : ''}`}>
                    {currentSpeed}
                  </div>
                  <div className="text-xs text-gray-500">km/h</div>
                </div>
                <div className="text-center border-l border-r border-gray-200">
                  <div className="text-lg font-bold text-gray-800">
                    {(distanceTraveled / 1000).toFixed(1)}
                  </div>
                  <div className="text-xs text-gray-500">km traveled</div>
                </div>
                <div className="text-center">
                  <div className="text-lg font-bold text-gray-800">
                    {Math.round((distanceTraveled / totalRouteDistance) * 100)}%
                  </div>
                  <div className="text-xs text-gray-500">complete</div>
                </div>
              </div>
              
              {/* Controls */}
              <div className="bg-gray-50 p-3 flex gap-2">
                <button
                  onClick={stopNavigation}
                  className="flex-1 px-4 py-2 bg-red-600 hover:bg-red-700 text-white rounded-lg font-medium transition-colors text-sm"
                >
                  Stop Navigation
                </button>
                <button
                  onClick={handleClearRoute}
                  className="px-4 py-2 bg-gray-300 hover:bg-gray-400 text-gray-700 rounded-lg transition-colors"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>
          ) : (
            // Route Preview - Not Started
            <div>
              <div className="p-4">
                <div className="flex items-start justify-between mb-3">
                  <div className="flex-1">
                    <h3 className="font-bold text-lg mb-2 flex items-center gap-2">
                      <Navigation className="w-5 h-5 text-blue-600" />
                      রুট তথ্য / Route Info
                    </h3>
                    <div className="space-y-2">
                      <div className="flex items-center gap-3 text-sm">
                        <span className="text-2xl">📏</span>
                        <div>
                          <div className="font-semibold text-gray-800">দূরত্ব / Distance</div>
                          <div className="text-gray-600">{routeInfo.distance}</div>
                        </div>
                      </div>
                      <div className="flex items-center gap-3 text-sm">
                        <span className="text-2xl">⏱️</span>
                        <div>
                          <div className="font-semibold text-gray-800">সময় / Duration</div>
                          <div className="text-gray-600">{routeInfo.duration}</div>
                        </div>
                      </div>
                    </div>
                  </div>
                  <button
                    onClick={handleClearRoute}
                    className="text-gray-400 hover:text-gray-600 p-1"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>
                
                {/* First Step Preview */}
                {routeSteps.length > 0 && (
                  <div className="mb-3 p-3 bg-gradient-to-r from-blue-50 to-indigo-50 rounded-lg border border-blue-200">
                    <div className="flex items-center gap-3">
                      <div className="text-blue-600 flex-shrink-0">
                        {getTurnIcon(routeSteps[0].maneuverType, routeSteps[0].maneuverModifier)}
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="text-xs font-medium text-blue-600 mb-1">FIRST STEP</div>
                        <div className="font-semibold text-gray-800 truncate">
                          {routeSteps[0].name}
                        </div>
                        {routeSteps[0].instruction && (
                          <div className="text-xs text-gray-600 mt-1">
                            {routeSteps[0].instruction}
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                )}
                
                <div className="flex items-center gap-2 text-xs text-gray-600 mb-3 p-2 bg-blue-50 rounded-lg">
                  <span>🟢</span>
                  <span>শুরুর স্থান</span>
                  <span>→</span>
                  <span>🔴</span>
                  <span>গন্তব্য</span>
                </div>
              </div>
              
              {/* Start Navigation Button */}
              <div className="bg-gradient-to-r from-blue-600 to-blue-700 p-4">
                <button
                  onClick={startNavigation}
                  className="w-full bg-white hover:bg-gray-100 text-blue-700 font-bold py-3 px-4 rounded-lg transition-colors flex items-center justify-center gap-2"
                >
                  <Navigation className="w-5 h-5" />
                  Start Navigation
                </button>
                <p className="text-xs text-blue-100 text-center mt-2">
                  📍 Live tracking will begin when you start
                </p>
              </div>
            </div>
          )}
        </div>
      )}

      {isAddingReport && (
        <div className="absolute bottom-4 left-1/2 transform -translate-x-1/2 z-[1000] bg-blue-600 text-white px-6 py-3 rounded-full shadow-lg">
          Click anywhere on the map to add a report
        </div>
      )}

      <ReportModal
        isOpen={modalOpen}
        onClose={handleModalClose}
        onSubmit={handleModalSubmit}
        coordinates={selectedCoordinates}
      />

      {isLoading && (
        <div className="absolute inset-0 z-[2001] flex items-center justify-center bg-black bg-opacity-30">
          <div className="bg-white p-4 rounded-lg shadow-xl">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
          </div>
        </div>
      )}

      {/* Street View Modal */}
      {showStreetView && streetViewLocation && (
        <StreetView
          latitude={streetViewLocation.lat}
          longitude={streetViewLocation.lng}
          locationName={streetViewLocation.name}
          onClose={handleCloseStreetView}
        />
      )}

      {/* Route Success Notification */}
      {showRouteSuccess && (
        <div className="absolute top-24 left-1/2 transform -translate-x-1/2 z-[1001] bg-green-600 text-white px-6 py-3 rounded-lg shadow-xl flex items-center gap-3 animate-slide-down">
          <div className="bg-white rounded-full p-1">
            <svg className="w-5 h-5 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
            </svg>
          </div>
          <span className="font-medium">রুট তৈরি হয়েছে! / Route calculated!</span>
        </div>
      )}
    </div>
  );
}
