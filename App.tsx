import React from 'react';
import { HashRouter as Router, Routes, Route } from 'react-router-dom';
import { AppProvider, useAppContext } from './AppContext';
import { LogoIcon } from './icons';

import BottomNav from './components/BottomNav';
import AdBanner from './components/AdBanner';
import AuthModal from './components/AuthModal';

import Home from './pages/Home';
import ProductDetails from './pages/ProductDetails';
import Saved from './pages/Saved';
import History from './pages/History';
import Profile from './pages/Profile';
import AIBot from './pages/AIBot';
import Admin from './pages/Admin';

const Layout: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  return (
    <div className="flex flex-col h-[100dvh] w-full max-w-md mx-auto bg-white shadow-2xl relative overflow-hidden">
      <div className="flex-1 overflow-hidden relative">
        {children}
      </div>
      
      {/* Footer Container - Ad is directly above the bottom navigation */}
      <div className="flex flex-col z-50 bg-white w-full">
        <AdBanner />
        <BottomNav />
      </div>
      
      <AuthModal />
    </div>
  );
};

const MainApp: React.FC = () => {
  const { isInitializing } = useAppContext();

  if (isInitializing) {
    return (
      <div className="flex h-[100dvh] w-full max-w-md mx-auto items-center justify-center bg-white shadow-2xl">
        <div className="flex flex-col items-center animate-pulse">
          <LogoIcon className="w-28 h-28 mb-6 drop-shadow-xl" />
          <h1 className="text-3xl font-extrabold text-[#073b6b] tracking-tight mb-8">MediSnap</h1>
          <div className="w-10 h-10 border-4 border-[#6ba7d8] border-t-[#073b6b] rounded-full animate-spin"></div>
        </div>
      </div>
    );
  }

  return (
    <Router>
      <Layout>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/product/:id" element={<ProductDetails />} />
          <Route path="/saved" element={<Saved />} />
          <Route path="/history" element={<History />} />
          <Route path="/profile" element={<Profile />} />
          <Route path="/bot" element={<AIBot />} />
          <Route path="/admin" element={<Admin />} />
        </Routes>
      </Layout>
    </Router>
  );
};

const App: React.FC = () => {
  return (
    <AppProvider>
      <div className="min-h-screen w-full bg-gray-900 flex justify-center sm:py-4">
        <MainApp />
      </div>
    </AppProvider>
  );
};

export default App;