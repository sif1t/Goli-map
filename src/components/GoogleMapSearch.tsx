"use client";

import { useState, useEffect, useRef } from "react";
import { Search, X, Navigation, ArrowRightLeft, MapPin, Clock, TrendingUp, Star, Phone, Globe, Navigation2, ChevronRight } from "lucide-react";
import type { Report } from "@/lib/database.types";

interface SearchResult {
  id: string;
  name: string;
  displayName: string;
  address?: string;
  lat: number;
  lon: number;
  type: "place" | "report" | "address" | "poi";
  category?: string;
  icon?: string;
  distance?: string;
  rating?: number;
  phone?: string;
  website?: string;
  openNow?: boolean;
}

interface MapSearchProps {
  reports: Report[];
  onLocationSelect: (lat: number, lng: number, zoom?: number) => void;
  onDirectionsRequest?: (from: [number, number], to: [number, number]) => void;
  onMeasureDistance?: () => void;
}

export default function GoogleMapSearch({
  reports,
  onLocationSelect,
  onDirectionsRequest,
  onMeasureDistance,
}: MapSearchProps) {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<SearchResult[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [showResults, setShowResults] = useState(false);
  const [showDirections, setShowDirections] = useState(false);
  const [fromLocation, setFromLocation] = useState("");
  const [toLocation, setToLocation] = useState("");
  const searchRef = useRef<HTMLDivElement>(null);

  // Close results when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (searchRef.current && !searchRef.current.contains(event.target as Node)) {
        setShowResults(false);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  // Auto-complete search with debounce
  useEffect(() => {
    const searchTimeout = setTimeout(() => {
      if (query.trim().length < 2) {
        setResults([]);
        setShowResults(false);
        return;
      }

      performSearch();
    }, 200); // Faster response like Google

    return () => clearTimeout(searchTimeout);
  }, [query, reports]);

  const performSearch = async () => {
    setIsSearching(true);
    const searchResults: SearchResult[] = [];

    // 1. Search through user reports (highest priority)
    const reportResults = reports
      .filter(
        (report) =>
          report.title.toLowerCase().includes(query.toLowerCase()) ||
          report.description.toLowerCase().includes(query.toLowerCase())
      )
      .slice(0, 3)
      .map((report) => ({
        id: `report-${report.id}`,
        name: report.title,
        displayName: report.title,
        address: report.description.substring(0, 60),
        lat: report.latitude,
        lon: report.longitude,
        type: "report" as const,
        category: "User Report",
        icon: "📍",
      }));

    searchResults.push(...reportResults);

    // 2. Search places using Advanced Nominatim (like Google)
    try {
      // Multiple search strategies for better results
      const searches = [
        // Primary search - structured
        fetch(
          `https://nominatim.openstreetmap.org/search?` +
          `format=json&` +
          `q=${encodeURIComponent(query)}&` +
          `limit=10&` +
          `addressdetails=1&` +
          `extratags=1&` +
          `namedetails=1&` +
          `dedupe=1`
        ),
      ];

      const responses = await Promise.all(searches);
      const allPlaces = [];

      for (const response of responses) {
        if (response.ok) {
          const places = await response.json();
          allPlaces.push(...places);
        }
      }

      // Remove duplicates and categorize
      const seenIds = new Set();
      const placeResults = allPlaces
        .filter((place: any) => {
          if (seenIds.has(place.place_id)) return false;
          seenIds.add(place.place_id);
          return true;
        })
        .slice(0, 12)
        .map((place: any) => {
          const category = getCategoryFromType(place.type, place.class);
          return {
            id: `place-${place.place_id}`,
            name: place.name || place.display_name.split(',')[0],
            displayName: place.display_name,
            address: getFormattedAddress(place.address),
            lat: parseFloat(place.lat),
            lon: parseFloat(place.lon),
            type: determineType(place) as any,
            category,
            icon: getIconForCategory(category),
          };
        });
      
      searchResults.push(...placeResults);
    } catch (error) {
      console.error("Error searching places:", error);
    }

    setResults(searchResults);
    setIsSearching(false);
    setShowResults(true);
  };

  const getCategoryFromType = (type: string, classType: string): string => {
    const categoryMap: Record<string, string> = {
      'shop': '🏪 Shop',
      'restaurant': '🍽️ Restaurant',
      'cafe': '☕ Cafe',
      'hospital': '🏥 Hospital',
      'school': '🏫 School',
      'bank': '🏦 Bank',
      'atm': '💳 ATM',
      'mosque': '🕌 Mosque',
      'park': '🌳 Park',
      'bus_stop': '🚌 Bus Stop',
      'hotel': '🏨 Hotel',
      'pharmacy': '💊 Pharmacy',
      'police': '👮 Police',
      'fuel': '⛽ Fuel Station',
      'road': '🛣️ Road',
      'residential': '🏘️ Area',
      'suburb': '📍 Location',
    };

    return categoryMap[type] || categoryMap[classType] || '📍 Place';
  };

  const getIconForCategory = (category: string): string => {
    return category.split(' ')[0] || '📍';
  };

  const determineType = (place: any): string => {
    if (place.type === 'house' || place.type === 'building') return 'address';
    if (place.class === 'amenity' || place.class === 'shop') return 'poi';
    return 'place';
  };

  const getFormattedAddress = (address: any): string => {
    if (!address) return '';
    const parts = [];
    if (address.road) parts.push(address.road);
    if (address.suburb) parts.push(address.suburb);
    if (address.city) parts.push(address.city);
    return parts.join(', ') || '';
  };

  const handleResultClick = (result: SearchResult) => {
    // Google Maps-style zoom based on type
    let zoom = 17;
    if (result.type === 'report') zoom = 18;
    if (result.type === 'poi') zoom = 19;
    if (result.type === 'address') zoom = 19;
    
    onLocationSelect(result.lat, result.lon, zoom);
    setShowResults(false);
    setQuery(result.name);
  };

  const handleClear = () => {
    setQuery("");
    setResults([]);
    setShowResults(false);
  };

  const handleGetCurrentLocation = () => {
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          onLocationSelect(position.coords.latitude, position.coords.longitude, 17);
          setQuery("Your Location");
          setShowResults(false);
        },
        (error) => {
          console.error("Error getting location:", error);
          alert("Unable to get your location. Please enable location services.");
        }
      );
    } else {
      alert("Geolocation is not supported by your browser.");
    }
  };

  const handleShowDirections = () => {
    setShowDirections(!showDirections);
  };

  return (
    <div ref={searchRef} className="absolute top-4 left-4 z-[1000] w-full max-w-md">
      {/* Main Search Box - Google Maps Style */}
      <div className="bg-white rounded-lg shadow-lg overflow-hidden">
        {!showDirections ? (
          // Single Search Mode
          <div className="flex items-center p-3 gap-2 border-b border-gray-100">
            <Search className="w-5 h-5 text-gray-400 flex-shrink-0" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onFocus={() => query.length >= 2 && setShowResults(true)}
              placeholder="Search Google Maps"
              className="flex-1 outline-none text-sm placeholder-gray-400"
              autoComplete="off"
            />
            {query && (
              <button
                onClick={handleClear}
                className="text-gray-400 hover:text-gray-600 p-1"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>
        ) : (
          // Directions Mode
          <div className="p-3 space-y-2">
            <div className="flex items-center gap-2 mb-3">
              <button
                onClick={() => setShowDirections(false)}
                className="text-gray-600 hover:text-gray-800"
              >
                <X className="w-5 h-5" />
              </button>
              <span className="font-medium text-sm">Get Directions</span>
            </div>
            
            <div className="flex items-center gap-2 p-2 bg-gray-50 rounded-md">
              <div className="w-3 h-3 bg-blue-500 rounded-full"></div>
              <input
                type="text"
                value={fromLocation}
                onChange={(e) => setFromLocation(e.target.value)}
                placeholder="Choose starting point"
                className="flex-1 bg-transparent outline-none text-sm"
              />
            </div>
            
            <div className="flex items-center gap-2 p-2 bg-gray-50 rounded-md">
              <div className="w-3 h-3 bg-red-500 rounded-full"></div>
              <input
                type="text"
                value={toLocation}
                onChange={(e) => setToLocation(e.target.value)}
                placeholder="Choose destination"
                className="flex-1 bg-transparent outline-none text-sm"
              />
            </div>
          </div>
        )}

        {/* Quick Actions - Google Maps Style */}
        <div className="flex items-center gap-1 px-2 py-2 bg-gray-50 border-t border-gray-100 overflow-x-auto">
          <button
            onClick={handleGetCurrentLocation}
            className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-blue-600 hover:bg-blue-50 rounded-full transition-colors whitespace-nowrap"
          >
            <Navigation className="w-3.5 h-3.5" />
            <span>My Location</span>
          </button>
          
          <button
            onClick={handleShowDirections}
            className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-blue-600 hover:bg-blue-50 rounded-full transition-colors whitespace-nowrap"
          >
            <ArrowRightLeft className="w-3.5 h-3.5" />
            <span>Directions</span>
          </button>
          
          {onMeasureDistance && (
            <button
              onClick={onMeasureDistance}
              className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-blue-600 hover:bg-blue-50 rounded-full transition-colors whitespace-nowrap"
            >
              <Ruler className="w-3.5 h-3.5" />
              <span>Measure</span>
            </button>
          )}
        </div>

        {/* Search Results - Google Maps Style */}
        {showResults && results.length > 0 && !showDirections && (
          <div className="max-h-96 overflow-y-auto">
            {results.map((result, index) => (
              <button
                key={result.id}
                onClick={() => handleResultClick(result)}
                className="w-full p-3 hover:bg-gray-50 transition-colors text-left border-b border-gray-100 last:border-b-0"
              >
                <div className="flex items-start gap-3">
                  <div className="w-10 h-10 rounded-full bg-gray-100 flex items-center justify-center flex-shrink-0 text-lg">
                    {result.icon}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-gray-900 truncate">
                      {result.name}
                    </p>
                    {result.category && (
                      <p className="text-xs text-gray-500 mt-0.5">
                        {result.category}
                      </p>
                    )}
                    {result.address && (
                      <p className="text-xs text-gray-400 mt-1 line-clamp-1">
                        {result.address}
                      </p>
                    )}
                  </div>
                  <div className="text-xs text-gray-400 flex-shrink-0">
                    {result.type === "report" && (
                      <span className="px-2 py-0.5 bg-red-100 text-red-600 rounded-full text-xs">
                        Report
                      </span>
                    )}
                  </div>
                </div>
              </button>
            ))}
          </div>
        )}

        {/* Loading State */}
        {isSearching && (
          <div className="p-4 text-center">
            <div className="inline-block h-5 w-5 animate-spin rounded-full border-2 border-blue-600 border-t-transparent"></div>
            <p className="text-xs text-gray-500 mt-2">Searching...</p>
          </div>
        )}

        {/* No Results */}
        {showResults && !isSearching && results.length === 0 && query.length >=  2 && (
          <div className="p-4 text-center text-sm text-gray-500">
            No results found for "{query}"
          </div>
        )}
      </div>

      {/* Search Tips - Google Style */}
      {query.length === 0 && !showDirections && (
        <div className="mt-2 text-xs text-gray-500 px-2">
          Try: "Restaurant near me", "Dhanmondi ATM", "Gulshan Lake"
        </div>
      )}
    </div>
  );
}
