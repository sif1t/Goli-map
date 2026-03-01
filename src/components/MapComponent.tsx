'use client';

import { useEffect, useState, useRef } from 'react';
import { MapContainer, TileLayer, Marker, Popup, useMapEvents, useMap, LayersControl, Polyline, Circle } from 'react-leaflet';
import { Icon } from 'leaflet';
import type { LatLngExpression } from 'leaflet';
import { MapPin, AlertTriangle, Droplets, Store, X, Navigation, Satellite, Map as MapIcon, Layers as LayersIcon, Camera } from 'lucide-react';
import type { Report, ReportType } from '@/lib/database.types';
import GoogleMapSearch from './GoogleMapSearch';
import StreetView from './StreetView';
import 'leaflet/dist/leaflet.css';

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
  const [routeEnd, setRouteEnd] = useState<LatLngExpression | null>(null);
  const [showStreetView, setShowStreetView] = useState(false);
  const [streetViewLocation, setStreetViewLocation] = useState<{ lat: number; lng: number; name?: string } | null>(null);
  const [showUserLocation, setShowUserLocation] = useState(false);
  const [locationAccuracy, setLocationAccuracy] = useState<number>(50); // Default accuracy radius in meters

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
        `https://router.project-osrm.org/route/v1/driving/${from[1]},${from[0]};${to[1]},${to[0]}?overview=full&geometries=geojson`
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

        // Fit map to show entire route
        setMapCenter(from as LatLngExpression);
        setMapZoom(12);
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
  };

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

        {reports.map((report) => (
          <Marker
            key={report.id}
            position={[report.latitude, report.longitude]}
            icon={icons[report.type]}
          >
            <Popup>
              <div className="p-2">
                <div className="flex items-center gap-2 mb-2">
                  {reportTypeLabels[report.type].icon}
                  <span className="font-semibold text-sm">
                    {reportTypeLabels[report.type].label}
                  </span>
                </div>
                <h3 className="font-bold text-base mb-1">{report.title}</h3>
                <p className="text-sm text-gray-600 mb-2">{report.description}</p>
                <p className="text-xs text-gray-400">
                  {new Date(report.created_at).toLocaleDateString()}
                </p>
              </div>
            </Popup>
          </Marker>
        ))}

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

      {/* Route Information Display */}
      {routeInfo && (
        <div className="absolute top-20 left-4 z-[1000] bg-white rounded-lg shadow-lg p-4 max-w-xs">
          <div className="flex items-start justify-between mb-2">
            <div>
              <h3 className="font-bold text-sm mb-1">রুট তথ্য / Route Info</h3>
              <div className="space-y-1 text-xs text-gray-600">
                <p>📏 দূরত্ব: {routeInfo.distance}</p>
                <p>⏱️ সময়: {routeInfo.duration}</p>
              </div>
            </div>
            <button
              onClick={handleClearRoute}
              className="text-gray-400 hover:text-gray-600"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
          <div className="text-xs text-blue-600 mt-2">
            🟢 শুরু → 🔴 গন্তব্য
          </div>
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
    </div>
  );
}
