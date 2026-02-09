"use client";

import { useState } from "react";
import { useAuth } from "./AuthProvider";
import AuthModal from "./AuthModal";
import { LogIn, LogOut, UserCircle } from "lucide-react";

export default function AppHeader() {
  const { user, loading, signOut } = useAuth();
  const [showAuthModal, setShowAuthModal] = useState(false);
  const [authMode, setAuthMode] = useState<"login" | "register">("login");

  const handleLoginClick = () => {
    setAuthMode("login");
    setShowAuthModal(true);
  };

  const handleRegisterClick = () => {
    setAuthMode("register");
    setShowAuthModal(true);
  };

  const handleSignOut = async () => {
    await signOut();
    window.location.reload();
  };

  return (
    <>
      <header className="absolute top-4 right-4 z-[1000] flex items-center gap-2">
        {loading ? (
          <div className="bg-white rounded-lg shadow-lg px-4 py-2">
            <div className="animate-pulse w-20 h-6 bg-gray-200 rounded"></div>
          </div>
        ) : user ? (
          <div className="flex items-center gap-2">
            <div className="bg-white rounded-lg shadow-lg px-4 py-2 flex items-center gap-2">
              <UserCircle className="w-5 h-5 text-blue-600" />
              <span className="text-sm font-medium text-gray-700">
                {user.user_metadata?.full_name || user.email?.split("@")[0]}
              </span>
            </div>
            <button
              onClick={handleSignOut}
              className="bg-red-600 hover:bg-red-700 text-white rounded-lg shadow-lg px-4 py-2 flex items-center gap-2 transition-colors"
            >
              <LogOut className="w-4 h-4" />
              <span className="text-sm font-medium">Logout</span>
            </button>
          </div>
        ) : (
          <div className="flex items-center gap-2">
            <button
              onClick={handleLoginClick}
              className="bg-white hover:bg-gray-50 text-gray-700 rounded-lg shadow-lg px-4 py-2 flex items-center gap-2 transition-colors border border-gray-200"
            >
              <LogIn className="w-4 h-4" />
              <span className="text-sm font-medium">Login</span>
            </button>
            <button
              onClick={handleRegisterClick}
              className="bg-blue-600 hover:bg-blue-700 text-white rounded-lg shadow-lg px-4 py-2 flex items-center gap-2 transition-colors"
            >
              <UserCircle className="w-4 h-4" />
              <span className="text-sm font-medium">Register</span>
            </button>
          </div>
        )}
      </header>

      <AuthModal
        isOpen={showAuthModal}
        onClose={() => setShowAuthModal(false)}
        initialMode={authMode}
      />
    </>
  );
}
