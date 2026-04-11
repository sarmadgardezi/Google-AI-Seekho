import React from 'react';

const Features = () => {
  return (
    <section className="py-24 bg-white">
      <div className="max-w-6xl mx-auto px-6">
        {/* Header Area: Title and Testimonial */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 mb-20 items-end">
          {/* Left Side: Title & Subtitle */}
          <div className="relative">
            <div className="absolute -top-4 left-44 bg-[#ffce43] text-black text-[10px] font-black px-3 py-1 rounded-lg rotate-12 shadow-sm uppercase tracking-wider">
              No-code
            </div>
            <h2 className="text-4xl md:text-5xl font-bold text-[#1e1e1e] tracking-tight leading-tight mb-6">
              Automate your call <br />
              processes with AI
            </h2>
            <p className="text-gray-500 font-medium max-w-md leading-relaxed">
              Build the perfect AI employee to handle sales, bookings, surveys 
              and all your customer support with no code or skills.
            </p>
          </div>

          {/* Right Side: Testimonial */}
          <div className="flex flex-col items-start lg:items-end">
            <div className="bg-white p-6 rounded-3xl border border-gray-50 shadow-[0_20px_50px_rgba(0,0,0,0.04)] max-w-sm">
              <div className="flex items-center gap-3 mb-3">
                <div className="w-10 h-10 rounded-full overflow-hidden bg-gray-100 border-2 border-white shadow-sm">
                  <img src="https://ui-avatars.com/api/?name=Michael+Levitt&background=5837db&color=fff" alt="Michael Levitt" />
                </div>
                <div>
                  <h4 className="text-sm font-bold text-gray-900">Michael Levitt</h4>
                  <div className="flex gap-0.5 mt-0.5">
                    {[1, 2, 3, 4, 5].map((star) => (
                      <svg key={star} xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="#22c55e" className="w-3 h-3">
                        <path fillRule="evenodd" d="M10.788 3.21c.448-1.077 1.976-1.077 2.424 0l2.082 5.007 5.404.433c1.164.093 1.636 1.545.749 2.305l-4.117 3.527 1.257 5.273c.271 1.136-.964 2.033-1.96 1.425L12 18.354 7.373 21.18c-.996.608-2.231-.29-1.96-1.425l1.257-5.273-4.117-3.527c-.887-.76-.415-2.212.749-2.305l5.404-.433 2.082-5.006z" clipRule="evenodd" />
                      </svg>
                    ))}
                  </div>
                </div>
              </div>
              <p className="text-xs text-gray-500 leading-relaxed italic font-medium">
                "Callfluent is like having a powerhouse sales and support team working 24/7 - without missing a beat."
              </p>
            </div>
          </div>
        </div>

        {/* Features Cards Grid */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          {/* Card 1: Sales and Cold Calling */}
          <div className="bg-[#e9d5ff] p-10 rounded-[40px] flex flex-col min-h-[400px] group hover:scale-[1.02] transition-all duration-300 shadow-sm">
            <div className="mb-8">
              <span className="bg-white/40 border border-white/50 px-4 py-2 rounded-full text-[10px] font-bold text-[#5c3c8b] uppercase tracking-wider">
                100k+ minutes processed daily
              </span>
            </div>
            <h3 className="text-4xl font-bold text-[#1e1e1e] leading-tight mb-4">
              Sales and <br />
              Cold Calling
            </h3>
            <p className="text-[#5c3c8b] font-medium mt-auto">
              Automate outbound phone calls without human reps.
            </p>
          </div>

          {/* Card 2: Booking and Reminders */}
          <div className="bg-[#4f3adf] p-10 rounded-[40px] flex flex-col min-h-[400px] group hover:scale-[1.02] transition-all duration-300 shadow-xl shadow-[#4f3adf]/20">
            <div className="mb-8">
              <span className="bg-white/10 border border-white/20 px-4 py-2 rounded-full text-[10px] font-bold text-white uppercase tracking-wider">
                &gt; 50k actions triggered daily
              </span>
            </div>
            <h3 className="text-4xl font-bold text-white leading-tight mb-4">
              Booking and <br />
              Reminders
            </h3>
            <p className="text-white/70 font-medium mt-auto">
              Streamline your appointment booking process.
            </p>
          </div>

          {/* Card 3: Customer Support */}
          <div className="bg-[#33313d] p-10 rounded-[40px] flex flex-col min-h-[400px] group hover:scale-[1.02] transition-all duration-300 shadow-sm">
            <div className="mb-8">
              <span className="bg-white/5 border border-white/10 px-4 py-2 rounded-full text-[10px] font-bold text-gray-400 uppercase tracking-wider">
                &gt; 5k support agents deployed
              </span>
            </div>
            <h3 className="text-4xl font-bold text-white leading-tight mb-4">
              Customer <br />
              Support
            </h3>
            <p className="text-gray-400 font-medium mt-auto">
              Provide exceptional, 24/7 automated customer support.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
};

export default Features;
