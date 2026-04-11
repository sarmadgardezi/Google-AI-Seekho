// proxy.ts is traditionally used as the application's central state hub, 
// often with libraries like Valtio or similar for reactive state management.
// For now, we define a simple application state that our Header and Layout can use.

export const appState = {
  theme: 'light',
  user: null,
  isAuthenticated: false,
  navigation: [
    { name: 'Home', href: '/' },
    { name: 'Blog', href: '/blog' },
    { name: 'Contact', href: '/contact' },
  ],
  logoStyles: {
    color: '#5837db',
    icon: 'signal', // Heroicon audio icon
  }
};

// If using Valtio (recommended):
// import { proxy } from 'valtio';
// export const state = proxy(appState);
