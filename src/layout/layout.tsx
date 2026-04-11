import React from 'react';
import Header from './Header';

interface LayoutProps {
  children: React.ReactNode;
}

const Layout: React.FC<LayoutProps> = ({ children }) => {
  return (
    <div className="min-h-screen flex flex-col bg-white">
      <Header />
      <main className="flex-grow pt-24 max-w-6xl mx-auto w-full px-4 md:px-6">
        {children}
      </main>
      {/* Footer could be here too */}
    </div>
  );
};

export default Layout;
