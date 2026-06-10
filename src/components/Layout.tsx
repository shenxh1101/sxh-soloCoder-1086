import React, { useEffect } from 'react';
import { Outlet } from 'react-router-dom';
import { Sidebar } from './Sidebar';
import { useStore } from '../store/useStore';

export const Layout: React.FC = () => {
  const checkStagnantTopics = useStore(state => state.checkStagnantTopics);

  useEffect(() => {
    checkStagnantTopics();
    const interval = setInterval(checkStagnantTopics, 60000);
    return () => clearInterval(interval);
  }, [checkStagnantTopics]);

  return (
    <div className="flex h-screen bg-warm-gray overflow-hidden">
      <Sidebar />
      <main className="flex-1 overflow-y-auto">
        <div className="max-w-5xl mx-auto px-8 py-8">
          <Outlet />
        </div>
      </main>
    </div>
  );
};
