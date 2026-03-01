"use client";

import { useState, useEffect, useRef } from "react";
import { Search, X, Navigation, ArrowRightLeft, Ruler, Clock, Star, MapPin as PinIcon, MapPin, Phone, Globe, Heart, Share2, Bookmark, Camera } from "lucide-react";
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
  reviews?: number;
  openNow?: boolean;
  phone?: string;
  website?: string;
}

interface MapSearchProps {
  reports: Report[];
  onLocationSelect: (lat: number, lng: number, zoom?: number) => void;
  onDirectionsRequest?: (from: [number, number], to: [number, number]) => void;
  onMeasureDistance?: () => void;
  onStreetView?: (lat: number, lng: number, locationName?: string) => void;
}

export default function GoogleMapSearch({
  reports,
  onLocationSelect,
  onDirectionsRequest,
  onMeasureDistance,
  onStreetView,
}: MapSearchProps) {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<SearchResult[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [showResults, setShowResults] = useState(false);
  const [showDirections, setShowDirections] = useState(false);
  const [fromLocation, setFromLocation] = useState("");
  const [toLocation, setToLocation] = useState("");
  const [fromSuggestions, setFromSuggestions] = useState<SearchResult[]>([]);
  const [toSuggestions, setToSuggestions] = useState<SearchResult[]>([]);
  const [showFromSuggestions, setShowFromSuggestions] = useState(false);
  const [showToSuggestions, setShowToSuggestions] = useState(false);
  const [recentSearches, setRecentSearches] = useState<SearchResult[]>([]);
  const [savedPlaces, setSavedPlaces] = useState<SearchResult[]>([]);
  const [userLocation, setUserLocation] = useState<[number, number] | null>(null);
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
  const searchRef = useRef<HTMLDivElement>(null);

  // Quick search categories (Google Maps style) - Bilingual
  const categories = [
    { id: 'restaurants', label: 'রেস্টুরেন্ট', labelEn: 'Restaurants', icon: '🍽️', query: 'restaurant' },
    { id: 'gas', label: 'গ্যাস', labelEn: 'Gas', icon: '⛽', query: 'fuel station' },
    { id: 'groceries', label: 'মুদি', labelEn: 'Groceries', icon: '🛒', query: 'grocery' },
    { id: 'hotels', label: 'হোটেল', labelEn: 'Hotels', icon: '🏨', query: 'hotel' },
    { id: 'coffee', label: 'কফি', labelEn: 'Coffee', icon: '☕', query: 'cafe' },
    { id: 'atm', label: 'এটিএম', labelEn: 'ATMs', icon: '💳', query: 'atm' },
    { id: 'pharmacy', label: 'ফার্মেসি', labelEn: 'Pharmacy', icon: '💊', query: 'pharmacy' },
    { id: 'hospital', label: 'হাসপাতাল', labelEn: 'Hospital', icon: '🏥', query: 'hospital' },
  ];

  // Get user's current location
  useEffect(() => {
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          setUserLocation([position.coords.latitude, position.coords.longitude]);
        },
        (error) => {
          console.error("Location error:", error);
          // Silently fail - user can still search for locations
          // Set default to Dhaka, Bangladesh
          setUserLocation([23.8103, 90.4125]);
        },
        {
          enableHighAccuracy: false,
          timeout: 5000,
          maximumAge: 300000 // 5 minutes
        }
      );
    } else {
      // Default to Dhaka if geolocation not supported
      setUserLocation([23.8103, 90.4125]);
    }
  }, []);

  // Load recent searches from localStorage
  useEffect(() => {
    const saved = localStorage.getItem('recentSearches');
    if (saved) {
      setRecentSearches(JSON.parse(saved));
    }
  }, []);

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
  // Works with both English and Bangla text
  useEffect(() => {
    const searchTimeout = setTimeout(() => {
      const trimmedQuery = query.trim();
      
      // Check if query is empty or too short
      // For Bangla, even 1 character can be meaningful
      if (trimmedQuery.length === 0) {
        setResults([]);
        setShowResults(false);
        return;
      }
      
      // Allow shorter queries for better UX
      if (trimmedQuery.length >= 1) {
        performSearch();
      }
    }, 300); // Slightly slower to reduce API calls

    return () => clearTimeout(searchTimeout);
  }, [query, reports]);

  // Autocomplete for "from" location
  useEffect(() => {
    const searchTimeout = setTimeout(async () => {
      if (fromLocation.trim().length >= 2) {
        const suggestions = await searchLocationSuggestions(fromLocation);
        setFromSuggestions(suggestions);
        if (suggestions.length > 0) {
          setShowFromSuggestions(true);
        }
      } else {
        setFromSuggestions([]);
        setShowFromSuggestions(false);
      }
    }, 300);

    return () => clearTimeout(searchTimeout);
  }, [fromLocation]);

  // Autocomplete for "to" location
  useEffect(() => {
    const searchTimeout = setTimeout(async () => {
      if (toLocation.trim().length >= 2) {
        const suggestions = await searchLocationSuggestions(toLocation);
        setToSuggestions(suggestions);
        if (suggestions.length > 0) {
          setShowToSuggestions(true);
        }
      } else {
        setToSuggestions([]);
        setShowToSuggestions(false);
      }
    }, 300);

    return () => clearTimeout(searchTimeout);
  }, [toLocation]);

  const performSearch = async () => {
    setIsSearching(true);
    const searchResults: SearchResult[] = [];
    const searchQuery = selectedCategory || query;

    // 1. Search through user reports (highest priority)
    const reportResults = reports
      .filter(
        (report) =>
          report.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
          report.description.toLowerCase().includes(searchQuery.toLowerCase())
      )
      .slice(0, 3)
      .map((report) => {
        const distance = userLocation 
          ? calculateDistance(userLocation[0], userLocation[1], report.latitude, report.longitude)
          : undefined;
        
        return {
          id: `report-${report.id}`,
          name: report.title,
          displayName: report.title,
          address: report.description.substring(0, 60),
          lat: report.latitude,
          lon: report.longitude,
          type: "report" as const,
          category: "User Report",
          icon: "📍",
          distance,
        };
      });

    searchResults.push(...reportResults);

    // 2. Search places using Advanced Nominatim (Google Maps style)
    // Support both English and Bangla searches
    try {
      const response = await fetch(
        `https://nominatim.openstreetmap.org/search?` +
        `format=json&` +
        `q=${encodeURIComponent(searchQuery)}&` +
        `limit=15&` +
        `addressdetails=1&` +
        `extratags=1&` +
        `namedetails=1&` +
        `dedupe=1&` +
        `countrycodes=bd&` + // Focus on Bangladesh
        `accept-language=bn,en`, // Support Bangla and English
        {
          headers: {
            'Accept-Language': 'bn,en;q=0.9', // Bangla first, English as fallback
          },
        }
      );

      if (response.ok) {
        const places = await response.json();

        const placeResults = places
          .slice(0, 15)
          .map((place: any) => {
            const category = getCategoryFromType(place.type, place.class);
            const distance = userLocation 
              ? calculateDistance(userLocation[0], userLocation[1], parseFloat(place.lat), parseFloat(place.lon))
              : undefined;

            const rating = generateMockRating(); // Mock rating (in real app, use Google Places API)
            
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
              distance,
              rating: rating.rating,
              reviews: rating.reviews,
              openNow: Math.random() > 0.3, // Mock opening status
              phone: place.extratags?.phone,
              website: place.extratags?.website,
            };
          });
        
        searchResults.push(...placeResults);
      }
    } catch (error) {
      console.error("Error searching places:", error);
    }

    // Sort by distance if user location available
    if (userLocation) {
      searchResults.sort((a, b) => {
        const distA = parseFloat(a.distance || '999');
        const distB = parseFloat(b.distance || '999');
        return distA - distB;
      });
    }

    setResults(searchResults);
    setIsSearching(false);
    setShowResults(true);
  };

  // Calculate distance between two coordinates (Haversine formula)
  const calculateDistance = (lat1: number, lon1: number, lat2: number, lon2: number): string => {
    const R = 6371; // Radius of Earth in km
    const dLat = (lat2 - lat1) * Math.PI / 180;
    const dLon = (lon2 - lon1) * Math.PI / 180;
    const a = 
      Math.sin(dLat/2) * Math.sin(dLat/2) +
      Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
      Math.sin(dLon/2) * Math.sin(dLon/2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
    const distance = R * c;
    
    if (distance < 1) {
      return `${Math.round(distance * 1000)} m`;
    }
    return `${distance.toFixed(1)} km`;
  };

  // Generate mock rating (in production, use real API)
  const generateMockRating = () => {
    const rating = (Math.random() * 2 + 3).toFixed(1); // 3.0 - 5.0
    const reviews = Math.floor(Math.random() * 500) + 10;
    return { rating: parseFloat(rating), reviews };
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
    // Save to recent searches (Google Maps feature)
    const newRecent = [result, ...recentSearches.filter(r => r.id !== result.id)].slice(0, 10);
    setRecentSearches(newRecent);
    localStorage.setItem('recentSearches', JSON.stringify(newRecent));
    
    // Google Maps-style zoom based on type
    let zoom = 17;
    if (result.type === 'report') zoom = 18;
    if (result.type === 'poi') zoom = 19;
    if (result.type === 'address') zoom = 19;
    
    onLocationSelect(result.lat, result.lon, zoom);
    setShowResults(false);
    setQuery(result.name);
  };

  // Handle category quick search
  const handleCategoryClick = (categoryQuery: string) => {
    setSelectedCategory(categoryQuery);
    setQuery(categoryQuery);
    performSearch();
  };

  // Save to favorites
  const handleSavePlace = (result: SearchResult, e: React.MouseEvent) => {
    e.stopPropagation();
    if (savedPlaces.find(p => p.id === result.id)) {
      const newSaved = savedPlaces.filter(p => p.id !== result.id);
      setSavedPlaces(newSaved);
      localStorage.setItem('savedPlaces', JSON.stringify(newSaved));
    } else {
      const newSaved = [...savedPlaces, result];
      setSavedPlaces(newSaved);
      localStorage.setItem('savedPlaces', JSON.stringify(newSaved));
    }
  };

  // Share location
  const handleSharePlace = async (result: SearchResult, e: React.MouseEvent) => {
    e.stopPropagation();
    const shareUrl = `https://www.openstreetmap.org/?mlat=${result.lat}&mlon=${result.lon}#map=17/${result.lat}/${result.lon}`;
    if (navigator.share) {
      try {
        await navigator.share({
          title: result.name,
          text: `${result.name} - ${result.address}`,
          url: shareUrl,
        });
      } catch (err) {
        console.log('Share cancelled');
      }
    } else {
      navigator.clipboard.writeText(shareUrl);
      alert('📋 Link copied to clipboard!');
    }
  };

  // Render star rating
  const renderStars = (rating: number) => {
    const stars = [];
    for (let i = 1; i <= 5; i++) {
      stars.push(
        <Star
          key={i}
          className={`w-3 h-3 ${
            i <= rating ? 'fill-yellow-400 text-yellow-400' : 'text-gray-300'
          }`}
        />
      );
    }
    return stars;
  };

  const handleClear = () => {
    setQuery("");
    setResults([]);
    setShowResults(false);
  };

  const handleGetCurrentLocation = async () => {
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        async (position) => {
          onLocationSelect(position.coords.latitude, position.coords.longitude, 17);
          const locationName = await reverseGeocode(position.coords.latitude, position.coords.longitude);
          setQuery(locationName || "আমার অবস্থান / Your Location");
          setShowResults(false);
        },
        (error) => {
          console.error("Error getting location:", error);
          
          // Simple, unified error message for all cases
          const errorMessage = 
            "অবস্থান পাওয়া যাচ্ছে না / Unable to get your location.\n\n" +
            "📍 Please search for your location using the search bar.\n" +
            "📍 সার্চ বার ব্যবহার করে আপনার অবস্থান খুঁজুন।\n\n" +
            (error.code === error.PERMISSION_DENIED ? 
              "💡 Tip: Allow location permission in browser settings.\n💡 টিপ: ব্রাউজার সেটিংসে অবস্থান অনুমতি দিন।" : 
              "💡 Tip: You can search for any address or landmark.\n💡 টিপ: আপনি যেকোনো ঠিকানা বা স্থান খুঁজতে পারেন।"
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
      alert("আপনার ব্রাউজার জিওলোকেশন সাপোর্ট করে না / Geolocation is not supported by your browser.\n\n📍 Please use the search bar instead.");
    }
  };

  const handleShowDirections = async () => {
    if (!showDirections) {
      // Opening directions - set user's current location as starting point
      if (userLocation && !fromLocation) {
        const locationName = await reverseGeocode(userLocation[0], userLocation[1]);
        if (locationName) {
          setFromLocation(locationName);
        } else {
          setFromLocation('আমার অবস্থান / My Location');
        }
      }
    }
    setShowDirections(!showDirections);
  };

  // Reverse geocode: convert coordinates to place name
  const reverseGeocode = async (lat: number, lon: number): Promise<string | null> => {
    try {
      const response = await fetch(
        `https://nominatim.openstreetmap.org/reverse?` +
        `format=json&` +
        `lat=${lat}&` +
        `lon=${lon}&` +
        `zoom=16&` +
        `addressdetails=1&` +
        `accept-language=bn,en`
      );

      if (response.ok) {
        const result = await response.json();
        // Try to get a meaningful location name
        if (result.name) {
          return result.name;
        } else if (result.address) {
          const addr = result.address;
          // Build a readable address
          const parts = [];
          if (addr.road) parts.push(addr.road);
          if (addr.suburb) parts.push(addr.suburb);
          if (addr.city || addr.town || addr.village) {
            parts.push(addr.city || addr.town || addr.village);
          }
          if (parts.length > 0) {
            return parts.join(', ');
          }
        }
        return result.display_name?.split(',').slice(0, 2).join(',') || null;
      }
    } catch (error) {
      console.error('Reverse geocoding error:', error);
    }
    return null;
  };

  // Autocomplete search for location suggestions
  const searchLocationSuggestions = async (query: string): Promise<SearchResult[]> => {
    if (query.trim().length < 2) return [];

    try {
      const response = await fetch(
        `https://nominatim.openstreetmap.org/search?` +
        `format=json&` +
        `q=${encodeURIComponent(query)}&` +
        `limit=5&` +
        `addressdetails=1&` +
        `countrycodes=bd&` +
        `accept-language=bn,en`,
        {
          headers: {
            'Accept-Language': 'bn,en;q=0.9',
          },
        }
      );

      if (response.ok) {
        const places = await response.json();
        return places.map((place: any) => ({
          id: `suggestion-${place.place_id}`,
          name: place.name || place.display_name.split(',')[0],
          displayName: place.display_name,
          address: getFormattedAddress(place.address) || place.display_name,
          lat: parseFloat(place.lat),
          lon: parseFloat(place.lon),
          type: 'place' as const,
          icon: '📍',
        }));
      }
    } catch (error) {
      console.error('Autocomplete error:', error);
    }
    return [];
  };

  // Geocode location text to coordinates
  const geocodeLocation = async (locationText: string): Promise<[number, number] | null> => {
    try {
      const response = await fetch(
        `https://nominatim.openstreetmap.org/search?` +
        `format=json&` +
        `q=${encodeURIComponent(locationText)}&` +
        `limit=1&` +
        `countrycodes=bd&` +
        `accept-language=bn,en`
      );
      
      if (response.ok) {
        const results = await response.json();
        if (results.length > 0) {
          return [parseFloat(results[0].lat), parseFloat(results[0].lon)];
        }
      }
    } catch (error) {
      console.error("Geocoding error:", error);
    }
    return null;
  };

  // Request directions between two locations
  const handleGetDirections = async () => {
    if (!fromLocation.trim() || !toLocation.trim()) {
      alert('অনুগ্রহ করে শুরুর স্থান এবং গন্তব্য উভয়ই লিখুন / Please enter both starting point and destination');
      return;
    }

    setIsSearching(true);
    
    // Check if "from" location is user's current location
    let fromCoords: [number, number] | null = null;
    if (fromLocation.includes('আমার অবস্থান') || fromLocation.includes('My Location')) {
      if (userLocation) {
        fromCoords = userLocation;
      } else {
        alert('আপনার অবস্থান পাওয়া যাচ্ছে না / Your location is not available');
        setIsSearching(false);
        return;
      }
    } else {
      fromCoords = await geocodeLocation(fromLocation);
    }
    
    const toCoords = await geocodeLocation(toLocation);

    setIsSearching(false);

    if (!fromCoords) {
      alert(`শুরুর স্থান খুঁজে পাওয়া যায়নি: "${fromLocation}" / Starting point not found: "${fromLocation}"`);
      return;
    }

    if (!toCoords) {
      alert(`গন্তব্য খুঁজে পাওয়া যায়নি: "${toLocation}" / Destination not found: "${toLocation}"`);
      return;
    }

    // Call the directions request handler
    if (onDirectionsRequest) {
      onDirectionsRequest(fromCoords, toCoords);
    }

    // Close directions panel
    setShowDirections(false);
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
              onFocus={() => {
                if (query.length >= 1) {
                  setShowResults(true);
                } else if (recentSearches.length > 0) {
                  setShowResults(true);
                }
              }}
              placeholder="গুগল ম্যাপ খুঁজুন / Search Google Maps"
              className="flex-1 outline-none text-sm placeholder-gray-400"
              autoComplete="off"
              lang="bn" // Support Bangla input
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
              <span className="font-medium text-sm">দিকনির্দেশ পান / Get Directions</span>
            </div>
            
            <div className="flex items-center gap-2 p-2 bg-gray-50 rounded-md">
              <div className="w-3 h-3 bg-blue-500 rounded-full"></div>
              <input
                type="text"
                value={fromLocation}
                onChange={(e) => setFromLocation(e.target.value)}
                onFocus={() => {
                  if (fromSuggestions.length > 0 || fromLocation.trim().length >= 2) {
                    setShowFromSuggestions(true);
                  }
                }}
                onBlur={() => {
                  // Delay to allow click on suggestion
                  setTimeout(() => setShowFromSuggestions(false), 200);
                }}
                placeholder="শুরুর স্থান / Starting point"
                className="flex-1 bg-transparent outline-none text-sm"
                autoComplete="off"
              />
              {!fromLocation && userLocation && (
                <button
                  onClick={async () => {
                    const locationName = await reverseGeocode(userLocation[0], userLocation[1]);
                    setFromLocation(locationName || 'আমার অবস্থান / My Location');
                  }}
                  className="text-blue-600 hover:text-blue-700 flex items-center gap-1"
                  title="আমার অবস্থান ব্যবহার করুন / Use my location"
                >
                  <Navigation className="w-4 h-4" />
                </button>
              )}
              {fromLocation && (
                <button
                  onClick={() => {
                    setFromLocation("");
                    setFromSuggestions([]);
                  }}
                  className="text-gray-400 hover:text-gray-600"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>

            {/* From Location Suggestions Dropdown */}
            {showFromSuggestions && fromSuggestions.length > 0 && (
              <div className="bg-white border border-gray-200 rounded-md shadow-lg max-h-48 overflow-y-auto mt-1">
                {fromSuggestions.map((suggestion) => (
                  <button
                    key={suggestion.id}
                    onClick={() => {
                      setFromLocation(suggestion.name);
                      setShowFromSuggestions(false);
                      setFromSuggestions([]);
                    }}
                    className="w-full p-2 hover:bg-gray-50 text-left border-b border-gray-100 last:border-b-0"
                  >
                    <div className="flex items-center gap-2">
                      <MapPin className="w-4 h-4 text-gray-400 flex-shrink-0" />
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium text-gray-900 truncate">
                          {suggestion.name}
                        </p>
                        <p className="text-xs text-gray-500 truncate">
                          {suggestion.address}
                        </p>
                      </div>
                    </div>
                  </button>
                ))}
              </div>
            )}
            
            <div className="flex items-center gap-2 p-2 bg-gray-50 rounded-md">
              <div className="w-3 h-3 bg-red-500 rounded-full"></div>
              <input
                type="text"
                value={toLocation}
                onChange={(e) => setToLocation(e.target.value)}
                onFocus={() => {
                  if (toSuggestions.length > 0 || toLocation.trim().length >= 2) {
                    setShowToSuggestions(true);
                  }
                }}
                onBlur={() => {
                  // Delay to allow click on suggestion
                  setTimeout(() => setShowToSuggestions(false), 200);
                }}
                placeholder="গন্তব্য / Destination"
                className="flex-1 bg-transparent outline-none text-sm"
                autoComplete="off"
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    handleGetDirections();
                  }
                }}
              />
              {toLocation && (
                <button
                  onClick={() => {
                    setToLocation("");
                    setToSuggestions([]);
                  }}
                  className="text-gray-400 hover:text-gray-600"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>

            {/* To Location Suggestions Dropdown */}
            {showToSuggestions && toSuggestions.length > 0 && (
              <div className="bg-white border border-gray-200 rounded-md shadow-lg max-h-48 overflow-y-auto mt-1">
                {toSuggestions.map((suggestion) => (
                  <button
                    key={suggestion.id}
                    onClick={() => {
                      setToLocation(suggestion.name);
                      setShowToSuggestions(false);
                      setToSuggestions([]);
                    }}
                    className="w-full p-2 hover:bg-gray-50 text-left border-b border-gray-100 last:border-b-0"
                  >
                    <div className="flex items-center gap-2">
                      <MapPin className="w-4 h-4 text-gray-400 flex-shrink-0" />
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium text-gray-900 truncate">
                          {suggestion.name}
                        </p>
                        <p className="text-xs text-gray-500 truncate">
                          {suggestion.address}
                        </p>
                      </div>
                    </div>
                  </button>
                ))}
              </div>
            )}

            {/* Get Directions Button */}
            <button
              onClick={handleGetDirections}
              disabled={!fromLocation.trim() || !toLocation.trim() || isSearching}
              className={`w-full mt-2 py-2.5 px-4 rounded-lg font-medium text-sm transition-colors ${
                fromLocation.trim() && toLocation.trim() && !isSearching
                  ? 'bg-blue-600 text-white hover:bg-blue-700'
                  : 'bg-gray-200 text-gray-400 cursor-not-allowed'
              }`}
            >
              {isSearching ? (
                <span className="flex items-center justify-center gap-2">
                  <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                  খুঁজছি... / Searching...
                </span>
              ) : (
                <span>দিকনির্দেশ পান / Get Directions</span>
              )}
            </button>
          </div>
        )}

        {/* Quick Actions - Google Maps Style */}
        {!showDirections && (
          <div className="flex items-center gap-1 px-2 py-2 bg-gray-50 border-t border-gray-100 overflow-x-auto">
          <button
            onClick={handleGetCurrentLocation}
            className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-blue-600 hover:bg-blue-50 rounded-full transition-colors whitespace-nowrap"
          >
            <Navigation className="w-3.5 h-3.5" />
            <span>আমার অবস্থান</span>
          </button>
          
          <button
            onClick={handleShowDirections}
            className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-blue-600 hover:bg-blue-50 rounded-full transition-colors whitespace-nowrap"
          >
            <ArrowRightLeft className="w-3.5 h-3.5" />
            <span>দিকনির্দেশ</span>
          </button>
          
          {onMeasureDistance && (
            <button
              onClick={onMeasureDistance}
              className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-blue-600 hover:bg-blue-50 rounded-full transition-colors whitespace-nowrap"
            >
              <Ruler className="w-3.5 h-3.5" />
              <span>মাপুন</span>
            </button>
          )}
          
          {onStreetView && userLocation && (
            <button
              onClick={() => onStreetView(userLocation[0], userLocation[1], "Current Location")}
              className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-green-600 hover:bg-green-50 rounded-full transition-colors whitespace-nowrap"
            >
              <Camera className="w-3.5 h-3.5" />
              <span>রাস্তার দৃশ্য</span>
            </button>
          )}
          </div>
        )}

        {/* Category Quick Search - Google Maps Style */}
        {!showDirections && (
          <div className="flex items-center gap-1 px-2 py-2 bg-white border-t border-gray-100 overflow-x-auto">
            {categories.map((cat) => (
              <button
                key={cat.query}
                onClick={() => handleCategoryClick(cat.query)}
                className={`flex flex-col items-center gap-1 px-3 py-2 rounded-lg transition-colors whitespace-nowrap ${
                  selectedCategory === cat.query
                    ? 'bg-blue-50 text-blue-600'
                    : 'hover:bg-gray-50 text-gray-700'
                }`}
              >
                <span className="text-lg">{cat.icon}</span>
                <span className="text-xs font-medium">{cat.label}</span>
              </button>
            ))}
          </div>
        )}

        {/* Recent Searches - Google Maps Style */}
        {!showDirections && !query && recentSearches.length > 0 && showResults && (
          <div className="max-h-96 overflow-y-auto">
            <div className="px-3 py-2 bg-gray-50 border-b border-gray-100">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-gray-600">সাম্প্রতিক / Recent</span>
                <button
                  onClick={() => {
                    setRecentSearches([]);
                    localStorage.removeItem('recentSearches');
                  }}
                  className="text-xs text-blue-600 hover:underline"
                >
                  সব মুছুন / Clear all
                </button>
              </div>
            </div>
            {recentSearches.slice(0, 5).map((recent) => (
              <button
                key={recent.id}
                onClick={() => handleResultClick(recent)}
                className="w-full p-3 hover:bg-gray-50 transition-colors text-left border-b border-gray-100 last:border-b-0"
              >
                <div className="flex items-center gap-3">
                  <Clock className="w-5 h-5 text-gray-400 flex-shrink-0" />
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-gray-900 truncate">
                      {recent.name}
                    </p>
                    <p className="text-xs text-gray-400 truncate">
                      {recent.address}
                    </p>
                  </div>
                  {recent.distance && (
                    <span className="text-xs text-gray-500 flex-shrink-0">
                      {recent.distance}
                    </span>
                  )}
                </div>
              </button>
            ))}
          </div>
        )}

        {/* Search Results - Google Maps Style with Ratings & Distance */}
        {showResults && results.length > 0 && !showDirections && query && (
          <div className="max-h-96 overflow-y-auto">
            {results.map((result, index) => (
              <div
                key={result.id}
                onClick={() => handleResultClick(result)}
                className="w-full p-3 hover:bg-gray-50 transition-colors cursor-pointer border-b border-gray-100 last:border-b-0"
              >
                <div className="flex items-start gap-3">
                  <div className="w-10 h-10 rounded-full bg-gray-100 flex items-center justify-center flex-shrink-0 text-lg">
                    {result.icon}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between gap-2">
                      <p className="text-sm font-medium text-gray-900">
                        {result.name}
                      </p>
                      {result.distance && (
                        <span className="text-xs text-gray-500 flex-shrink-0 font-medium">
                          {result.distance}
                        </span>
                      )}
                    </div>
                    
                    {/* Rating & Reviews - Google Maps Style */}
                    {result.rating && result.reviews && (
                      <div className="flex items-center gap-1.5 mt-1">
                        <span className="text-xs font-medium text-gray-700">
                          {result.rating.toFixed(1)}
                        </span>
                        <div className="flex items-center gap-0.5">
                          {renderStars(Math.round(result.rating))}
                        </div>
                        <span className="text-xs text-gray-500">
                          ({result.reviews})
                        </span>
                      </div>
                    )}
                    
                    {/* Category */}
                    {result.category && (
                      <p className="text-xs text-gray-500 mt-0.5">
                        {result.category}
                        {result.openNow !== undefined && (
                          <span className={`ml-2 ${result.openNow ? 'text-green-600' : 'text-red-600'}`}>
                            • {result.openNow ? 'Open' : 'Closed'}
                          </span>
                        )}
                      </p>
                    )}
                    
                    {/* Address */}
                    {result.address && (
                      <p className="text-xs text-gray-400 mt-1 line-clamp-1">
                        {result.address}
                      </p>
                    )}
                    
                    {/* Action Buttons - Google Maps Style */}
                    <div className="flex items-center gap-3 mt-2">
                      {result.phone && (
                        <a
                          href={`tel:${result.phone}`}
                          onClick={(e) => e.stopPropagation()}
                          className="flex items-center gap-1 text-xs text-blue-600 hover:underline"
                        >
                          <Phone className="w-3 h-3" />
                          Call
                        </a>
                      )}
                      {result.website && (
                        <a
                          href={result.website}
                          target="_blank"
                          rel="noopener noreferrer"
                          onClick={(e) => e.stopPropagation()}
                          className="flex items-center gap-1 text-xs text-blue-600 hover:underline"
                        >
                          <Globe className="w-3 h-3" />
                          Website
                        </a>
                      )}
                      <button
                        onClick={(e) => handleSavePlace(result, e)}
                        className="flex items-center gap-1 text-xs text-blue-600 hover:underline"
                      >
                        <Bookmark 
                          className={`w-3 h-3 ${savedPlaces.find(p => p.id === result.id) ? 'fill-blue-600' : ''}`}
                        />
                        {savedPlaces.find(p => p.id === result.id) ? 'Saved' : 'Save'}
                      </button>
                      <button
                        onClick={(e) => handleSharePlace(result, e)}
                        className="flex items-center gap-1 text-xs text-blue-600 hover:underline"
                      >
                        <Share2 className="w-3 h-3" />
                        Share
                      </button>
                      {onStreetView && (
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            onStreetView(result.lat, result.lon, result.displayName);
                          }}
                          className="flex items-center gap-1 text-xs text-green-600 hover:underline"
                          title="Street View / রাস্তার দৃশ্য"
                        >
                          <Camera className="w-3 h-3" />
                          Street View
                        </button>
                      )}
                    </div>
                  </div>
                  
                  {result.type === "report" && (
                    <span className="px-2 py-0.5 bg-red-100 text-red-600 rounded-full text-xs flex-shrink-0">
                      রিপোর্ট / Report
                    </span>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Loading State */}
        {isSearching && (
          <div className="p-4 text-center">
            <div className="inline-block h-5 w-5 animate-spin rounded-full border-2 border-blue-600 border-t-transparent"></div>
            <p className="text-xs text-gray-500 mt-2">খুঁজছি... / Searching...</p>
          </div>
        )}

        {/* No Results */}
        {showResults && !isSearching && results.length === 0 && query.length >= 1 && (
          <div className="p-4 text-center text-sm text-gray-500">
            <p className="mb-1">কোন ফলাফল পাওয়া যায়নি</p>
            <p>No results found for "{query}"</p>
          </div>
        )}
      </div>

      {/* Search Tips & Saved Places - Google Style */}
      {!showDirections && !showResults && (
        <div className="mt-2">
          {savedPlaces.length > 0 && (
            <div className="bg-white rounded-lg shadow-md p-3 mb-2">
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-semibold text-gray-700 flex items-center gap-1">
                  <Bookmark className="w-3.5 h-3.5" />
                  সংরক্ষিত জায়গা / Saved Places
                </span>
              </div>
              <div className="space-y-1">
                {savedPlaces.slice(0, 3).map((place) => (
                  <button
                    key={place.id}
                    onClick={() => handleResultClick(place)}
                    className="w-full text-left px-2 py-1.5 hover:bg-gray-50 rounded text-xs text-gray-700 flex items-center gap-2"
                  >
                    <span>{place.icon}</span>
                    <span className="truncate">{place.name}</span>
                  </button>
                ))}
              </div>
            </div>
          )}
          <div className="text-xs text-gray-500 px-2 space-y-1">
            <p>👉 বাংলা: "ধনমন্দি রেস্টুরেন্ট", "গুলশান এটিএম", "হাসপাতাল"</p>
            <p>👉 English: "Restaurant near me", "Dhanmondi ATM", "Gulshan Lake"</p>
          </div>
        </div>
      )}
    </div>
  );
}
