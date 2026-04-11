import React from 'react';

const Header = () => {
  return (
    <header className="fixed top-0 left-0 right-0 z-50 bg-white/80 backdrop-blur-md">
      <div className="max-w-6xl mx-auto px-4 md:px-6 py-4 flex items-center justify-between">
        {/* Logo */}
        <div className="flex items-center space-x-2">
          <div className="w-10 h-10 bg-[#5837db] rounded-xl flex items-center justify-center p-2 shadow-lg shadow-[#5837db]/25">
            {/* Audio Icon (3 vertical bars with varying heights) */}
            <svg 
              viewBox="0 0 24 24" 
              fill="currentColor" 
              className="w-full h-full text-white"
            >
              <rect x="4" y="8" width="3" height="8" rx="1.5" />
              <rect x="10" y="4" width="3" height="16" rx="1.5" />
              <rect x="16" y="11" width="3" height="9" rx="1.5" />
            </svg>
          </div>
        </div>

        {/* Navigation */}
        <nav className="hidden md:flex items-center space-x-10">
          <a href="#" className="text-gray-600 hover:text-gray-900 font-medium transition-colors">Home</a>
          <a href="#" className="text-gray-600 hover:text-gray-900 font-medium transition-colors">Blog</a>
          <a href="#" className="text-gray-600 hover:text-gray-900 font-medium transition-colors">Contact</a>
        </nav>

        {/* Action Button */}
        <div>
          <button className="px-6 py-2.5 border-2 border-[#1a1a1b] rounded-full text-[#1a1a1b] font-semibold hover:bg-[#1a1a1b] hover:text-white transition-all duration-300">
            Sign In
          </button>
        </div>
      </div>
    </header>
  );
};

export default Header;
