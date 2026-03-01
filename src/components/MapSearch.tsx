"use client";

import { useState, useEffect, useRef } from "react";
import { Search, X, MapPin, Navigation } from "lucide-react";
import type { Report } from "@/lib/database.types";

interface SearchResult {
  id: string;
  name: string;
  displayName: string;
  lat: number;
  lon: number;
  type: "place" | "report";
}

interface MapSearchProps {
  reports: Report[];
  onLocationSelect: (lat: number, lng: number, zoom?: number) => void;
}

export default function MapSearch({ reports, onLocationSelect }: MapSearchProps) {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<SearchResult[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [showResults, setShowResults] = useState(false);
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

  // Search function with debounce
  useEffect(() => {
    const searchTimeout = setTimeout(() => {
      if (query.trim().length < 2) {
        setResults([]);
        return;
      }

      performSearch();
    }, 300);

    return () => clearTimeout(searchTimeout);
  }, [query, reports]);

  const performSearch = async () => {
    setIsSearching(true);
    const searchResults: SearchResult[] = [];

    // Search through reports
    const reportResults = reports
      .filter(
        (report) =>
          report.title.toLowerCase().includes(query.toLowerCase()) ||
          report.description.toLowerCase().includes(query.toLowerCase())
      )
      .slice(0, 5)
      .map((report) => ({
        id: `report-${report.id}`,
        name: report.title,
        displayName: `${report.title} - ${report.description.substring(0, 50)}...`,
        lat: report.latitude,
        lon: report.longitude,
        type: "report" as const,
      }));

    searchResults.push(...reportResults);

    // Search places using OpenStreetMap Nominatim
    // Include detailed search parameters to find alleys, lanes, and small streets
    try {
      const response = await fetch(
        `https://nominatim.openstreetmap.org/search?` +
        `format=json&` +
        `q=${encodeURIComponent(query)}&` +
        `limit=8&` +
        `countrycodes=bd&` + // BD for Bangladesh, remove or change as needed
        `addressdetails=1&` +
        `extratags=1&` +
        `namedetails=1`
      );

      if (response.ok) {
        const places = await response.json();
        const placeResults = places.map((place: any) => ({
          id: `place-${place.place_id}`,
          name: place.name || place.display_name,
          displayName: place.display_name,
          lat: parseFloat(place.lat),
          lon: parseFloat(place.lon),
          type: "place" as const,
        }));
        searchResults.push(...placeResults);
      }
    } catch (error) {
      console.error("Error searching places:", error);
    }

    setResults(searchResults);
    setIsSearching(false);
    setShowResults(true);
  };

  const handleResultClick = (result: SearchResult) => {
    // Zoom in more for better alley visibility
    onLocationSelect(result.lat, result.lon, result.type === "report" ? 18 : 17);
    setShowResults(false);
    setQuery("");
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
          // Zoom to level 17 to see all alleys in current area
          onLocationSelect(position.coords.latitude, position.coords.longitude, 17);
          setQuery("");
          setShowResults(false);
        },
        (error) => {
          console.error("Error getting location:", error);
          
          // Simple, unified error message
          const errorMessage = 
            "Unable to get your location.\n\n" +
            "📍 Please search for your location using the search bar.\n\n" +
            (error.code === error.PERMISSION_DENIED ? 
              "💡 Tip: Allow location permission in browser settings." : 
              "💡 Tip: You can search for any address or landmark."
            );
          
          alert(errorMessage);
        },
        {
          enableHighAccuracy: true,
          timeout: 10000,
          maximumAge: 0
        }
      );
    } else {
      alert("Geolocation is not supported by your browser.\n\n📍 Please use the search bar instead.");
    }
  };

  return (
    <div ref={searchRef} className="absolute top-4 left-4 z-[1000] w-full max-w-md">
      {/* Search Input */}
      <div className="bg-white rounded-lg shadow-lg">
        <div className="flex items-center p-3 gap-2">
          <Search className="w-5 h-5 text-gray-400 flex-shrink-0" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onFocus={() => query.length >= 2 && setShowResults(true)}
            placeholder="Search places or reports..."
            className="flex-1 outline-none text-sm"
          />
          {query && (
            <button
              onClick={handleClear}
              className="text-gray-400 hover:text-gray-600"
            >
              <X className="w-5 h-5" />
            </button>
          )}
          <button
            onClick={handleGetCurrentLocation}
            className="text-blue-600 hover:text-blue-700 p-1 rounded-md hover:bg-blue-50 transition-colors"
            title="Get current location"
          >
            <Navigation className="w-5 h-5" />
          </button>
        </div>

        {/* Search Results */}
        {showResults && results.length > 0 && (
          <div className="border-t border-gray-200 max-h-80 overflow-y-auto">
            {results.map((result) => (
              <button
                key={result.id}
                onClick={() => handleResultClick(result)}
                className="w-full p-3 hover:bg-gray-50 transition-colors text-left border-b border-gray-100 last:border-b-0"
              >
                <div className="flex items-start gap-3">
                  <MapPin
                    className={`w-5 h-5 flex-shrink-0 mt-0.5 ${
                      result.type === "report" ? "text-red-500" : "text-blue-500"
                    }`}
                  />
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-gray-900 truncate">
                      {result.name}
                    </p>
                    <p className="text-xs text-gray-500 line-clamp-2">
                      {result.displayName}
                    </p>
                    <span
                      className={`inline-block mt-1 text-xs px-2 py-0.5 rounded-full ${
                        result.type === "report"
                          ? "bg-red-100 text-red-700"
                          : "bg-blue-100 text-blue-700"
                      }`}
                    >
                      {result.type === "report" ? "Report" : "Place"}
                    </span>
                  </div>
                </div>
              </button>
            ))}
          </div>
        )}

        {/* No Results */}
        {showResults && query.length >= 2 && !isSearching && results.length === 0 && (
          <div className="p-4 text-center text-sm text-gray-500 border-t border-gray-200">
            No results found
          </div>
        )}

        {/* Loading */}
        {isSearching && (
          <div className="p-4 text-center border-t border-gray-200">
            <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-blue-600 mx-auto"></div>
          </div>
        )}
      </div>
    </div>
  );
}
