import React from 'react';
import { NavLink } from 'react-router-dom';
import { MessageSquare, LayoutDashboard, FileCheck2, Users2, Bell } from 'lucide-react';
import { useStore } from '../store/useStore';
import { cn } from '../lib/utils';

const navItems = [
  { path: '/', icon: MessageSquare, label: '动态墙', end: true },
  { path: '/topics', icon: LayoutDashboard, label: '议题板' },
  { path: '/decisions', icon: FileCheck2, label: '决策记录' },
  { path: '/team', icon: Users2, label: '成员状态' },
  { path: '/notifications', icon: Bell, label: '通知中心' },
];

export const Sidebar: React.FC = () => {
  const currentUser = useStore(state => state.getCurrentUser());
  const unreadCount = useStore(state => state.getUnreadCount());

  return (
    <aside className="h-screen w-64 bg-deep-navy text-white flex flex-col border-r border-deep-navy/30">
      <div className="p-6 border-b border-white/10">
        <h1 className="text-2xl font-serif font-bold tracking-tight">
          Async<span className="text-warm-orange">Flow</span>
        </h1>
        <p className="text-xs text-white/60 mt-1">异步协作，高效决策</p>
      </div>

      <nav className="flex-1 p-4 space-y-1">
        {navItems.map((item) => (
          <NavLink
            key={item.path}
            to={item.path}
            end={item.end}
            className={({ isActive }) => cn(
              'flex items-center gap-3 px-4 py-3 rounded-lg text-sm font-medium transition-all duration-200 group relative',
              isActive
                ? 'bg-warm-orange text-white shadow-lg shadow-warm-orange/20'
                : 'text-white/70 hover:text-white hover:bg-white/5'
            )}
          >
            <item.icon className="w-5 h-5 flex-shrink-0" strokeWidth={1.5} />
            <span>{item.label}</span>
            {item.path === '/notifications' && unreadCount > 0 && (
              <span className="ml-auto bg-red-500 text-white text-xs font-bold px-2 py-0.5 rounded-full min-w-[20px] text-center">
                {unreadCount > 99 ? '99+' : unreadCount}
              </span>
            )}
          </NavLink>
        ))}
      </nav>

      {currentUser && (
        <div className="p-4 border-t border-white/10">
          <div className="flex items-center gap-3">
            <div className="relative">
              <img
                src={currentUser.avatar}
                alt={currentUser.name}
                className="w-10 h-10 rounded-full object-cover border-2 border-white/20"
              />
              <div className={`absolute bottom-0 right-0 w-3 h-3 rounded-full border-2 border-deep-navy ${
                currentUser.status === 'online' ? 'bg-green-400' :
                currentUser.status === 'busy' ? 'bg-yellow-400' : 'bg-gray-400'
              }`} />
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium truncate">{currentUser.name}</p>
              <p className="text-xs text-white/50 truncate">
                {currentUser.currentFocus}
              </p>
            </div>
          </div>
        </div>
      )}
    </aside>
  );
};
