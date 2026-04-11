import React from 'react';

const Hero = () => {
  return (
    <section className="pt-20 pb-20 px-4 flex flex-col items-center text-center max-w-6xl mx-auto overflow-visible">
      {/* Top Badge */}
      <div className="bg-gray-100 rounded-full px-5 py-1.5 text-sm font-medium text-gray-600 mb-8 animate-fade-in">
        AI Can Now Make & Take Calls On Your Behalf!
      </div>

      {/* Hero Title with Floating Elements */}
      <div className="relative mb-8 max-w-4xl">
        {/* Yellow Floating Tag */}
        <div className="absolute -top-12 -left-20 md:-left-32 bg-[#ffce43] text-black text-sm font-bold px-4 py-2 rounded-2xl -rotate-12 shadow-md hidden sm:block">
          Inbound & Outbound Calls
        </div>

        {/* Purple Floating Tag */}
        <div className="absolute -top-4 -right-16 md:-right-24 bg-[#5837db] text-white text-sm font-bold px-4 py-2 rounded-xl rotate-12 shadow-md hidden sm:block">
          Human-Like
        </div>

        <h1 className="text-5xl md:text-7xl font-bold text-[#1e1e1e] tracking-tight leading-[1.1]">
          Next-Gen AI Voice Agents <br />
          For Businesses and Agencies
        </h1>
      </div>

      {/* Subtitle */}
      <p className="text-lg text-gray-500 max-w-2xl mb-10 leading-relaxed font-medium">
        Create artificial intelligence powered, human-like voice agents <br className="hidden md:block" />
        ready to handle inbound and outbound calls 24/7
      </p>

      {/* Buttons */}
      <div className="flex flex-col sm:flex-row gap-4 mb-16">
        <button className="bg-[#1e1e1e] text-white px-8 py-3.5 rounded-2xl font-bold hover:bg-[#333] transition-colors shadow-lg shadow-black/10">
          View Pricing
        </button>
        <button className="border-2 border-gray-200 bg-white text-[#1e1e1e] px-8 py-3.5 rounded-2xl font-bold flex items-center justify-center gap-2 hover:border-gray-300 transition-colors">
          <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className="w-5 h-5 opacity-70">
            <path d="M8.25 4.5a3.75 3.75 0 1 1 7.5 0v8.25a3.75 3.75 0 1 1-7.5 0V4.5Z" />
            <path d="M6 10.5a.75.75 0 0 1 .75.75 5.25 5.25 0 1 0 10.5 0 .75.75 0 0 1 1.5 0 6.75 6.75 0 1 1-13.5 0 .75.75 0 0 1 .75-.75Z" />
            <path d="M12 18.75a.75.75 0 0 1 .75.75v2.25a.75.75 0 0 1-1.5 0v-2.25a.75.75 0 0 1 .75-.75Z" />
          </svg>
          Try a conversation
        </button>
      </div>

      {/* Phone Mockup Section */}
      <div className="relative mt-8">
        {/* Mockup Container */}
        <div className="w-[320px] md:w-[380px] h-[550px] bg-white rounded-[45px] border-[12px] border-[#1e1e1e] shadow-2xl overflow-hidden relative mx-auto">
          {/* Speaker/Notch */}
          <div className="absolute top-0 left-1/2 -translate-x-1/2 w-28 h-6 bg-[#1e1e1e] rounded-b-2xl z-20"></div>

          {/* Screen Content */}
          <div className="pt-12 px-6 h-full flex flex-col items-center bg-[#f8fafc]">
            {/* User Profile */}
            <div className="flex flex-col items-center mb-8">
              <div className="w-20 h-20 bg-gray-200 rounded-full mb-3 border-2 border-white shadow-sm overflow-hidden">
                <img src="https://ui-avatars.com/api/?name=Nick&background=random" alt="Nick" className="w-full h-full object-cover" />
              </div>
              <h3 className="font-bold text-gray-900 text-lg">Nick from Callfluent</h3>
              <span className="bg-emerald-100 text-emerald-600 text-xs font-bold px-2.5 py-0.5 rounded-full mt-1 flex items-center gap-1">
                <span className="w-1.5 h-1.5 bg-emerald-500 rounded-full"></span> Available
              </span>
            </div>

            {/* Form Fields */}
            <div className="w-full space-y-4 mb-8">
              <div className="space-y-1">
                <p className="text-[10px] uppercase font-bold text-gray-400 pl-1 tracking-wider">Name</p>
                <div className="w-full h-12 bg-white border border-gray-100 rounded-xl shadow-[0_2px_10px_rgba(0,0,0,0.02)]"></div>
              </div>
              <div className="space-y-1">
                <p className="text-[10px] uppercase font-bold text-gray-400 pl-1 tracking-wider">Email Address</p>
                <div className="w-full h-12 bg-white border border-gray-100 rounded-xl shadow-[0_2px_10px_rgba(0,0,0,0.02)]"></div>
              </div>
            </div>

            {/* Talk Button */}
            <button className="mt-auto mb-8 w-full bg-[#5837db] text-white h-14 rounded-2xl font-bold flex items-center justify-center gap-2 shadow-lg shadow-[#5837db]/30 hover:scale-[1.02] active:scale-95 transition-all">
              <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className="w-5 h-5">
                <path d="M8.25 4.5a3.75 3.75 0 1 1 7.5 0v8.25a3.75 3.75 0 1 1-7.5 0V4.5Z" />
                <path d="M6 10.5a.75.75 0 0 1 .75.75 5.25 5.25 0 1 0 10.5 0 .75.75 0 0 1 1.5 0 6.75 6.75 0 1 1-13.5 0 .75.75 0 0 1 .75-.75Z" />
                <path d="M12 18.75a.75.75 0 0 1 .75.75v2.25a.75.75 0 0 1-1.5 0v-2.25a.75.75 0 0 1 .75-.75Z" />
              </svg>
              Talk with AI
            </button>
          </div>
        </div>

        {/* Side Floating Tags */}
        <div className="absolute left-[-100px] top-40 space-y-3 hidden lg:block z-30">
          <div className="bg-[#fff9e5] border border-yellow-100 text-gray-800 text-xs font-bold px-4 py-3 rounded-2xl shadow-sm flex items-center gap-2">
            <span>🇬🇧</span> English speaker
          </div>
          <div className="bg-white border border-gray-100 text-gray-800 text-xs font-bold px-4 py-3 rounded-2xl shadow-sm">
            Trained on Callfluent FAQs
          </div>
        </div>

        {/* Handwritten Pointer */}
        <div className="absolute right-[-140px] top-1/2 -translate-y-1/2 hidden xl:block pointer-events-none">
          <div className="relative">
            <p className="font-handwriting text-sm text-gray-800 italic absolute -top-8 left-4 -rotate-6">
              Try a FREE <br /> demo call!
            </p>
            <svg width="120" height="90" viewBox="0 0 120 90" fill="none" xmlns="http://www.w3.org/2000/svg" className="text-gray-400 rotate-[-15deg]">
              <path d="M10 10 C 20 40, 60 70, 70 30 C 75 10, 50 10, 45 40 C 40 70, 80 80, 110 85" stroke="currentColor" strokeWidth="2" strokeLinecap="round" fill="none" />
              <path d="M100 75 L 112 85 L 98 90" stroke="currentColor" strokeWidth="2" strokeLinecap="round" fill="none" />
            </svg>
          </div>
        </div>
      </div>
    </section>
  );
};

export default Hero;
