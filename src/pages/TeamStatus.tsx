import React, { useState } from 'react';
import { MemberCard } from '../components/MemberCard';
import { useStore } from '../store/useStore';
import { Users2, Clock, Globe, Search } from 'lucide-react';
import { cn } from '../lib/utils';

type StatusFilter = 'all' | 'online' | 'busy' | 'offline';

const statusLabels: Record<StatusFilter, string> = {
  all: '全部',
  online: '在线',
  busy: '忙碌',
  offline: '离线',
};

const TeamStatus: React.FC = () => {
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [searchQuery, setSearchQuery] = useState('');

  const users = useStore(state => state.users);
  const currentUserId = useStore(state => state.currentUserId);
  const decisions = useStore(state => state.decisions);

  const filteredUsers = users
    .filter(u => statusFilter === 'all' || u.status === statusFilter)
    .filter(u => 
      u.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      u.currentFocus.toLowerCase().includes(searchQuery.toLowerCase())
    )
    .sort((a, b) => {
      if (a.id === currentUserId) return -1;
      if (b.id === currentUserId) return 1;
      const statusOrder = { online: 0, busy: 1, offline: 2 };
      return statusOrder[a.status] - statusOrder[b.status];
    });

  const currentUser = users.find(u => u.id === currentUserId);
  const myDecisions = decisions.filter(d => d.ownerId === currentUserId);

  const stats = {
    total: users.length,
    online: users.filter(u => u.status === 'online').length,
    busy: users.filter(u => u.status === 'busy').length,
    offline: users.filter(u => u.status === 'offline').length,
  };

  const timezones = [...new Set(users.map(u => u.timezone))];

  return (
    <div className="space-y-6">
      <div className="animate-fadeIn">
        <h1 className="text-3xl font-serif font-bold text-deep-navy mb-2">成员状态</h1>
        <p className="text-neutral-500">了解团队成员当前状态，异步协作更高效</p>
      </div>

      {currentUser && (
        <div className="bg-gradient-to-r from-deep-navy to-deep-navy/90 rounded-xl p-6 text-white animate-fadeIn" style={{ animationDelay: '50ms' }}>
          <div className="flex items-start justify-between">
            <div className="flex items-center gap-4">
              <div className="relative">
                <img
                  src={currentUser.avatar}
                  alt={currentUser.name}
                  className="w-16 h-16 rounded-full object-cover border-3 border-white/20"
                />
                <div className={cn(
                  'absolute bottom-0 right-0 w-5 h-5 rounded-full border-3 border-deep-navy',
                  currentUser.status === 'online' ? 'bg-green-400' :
                  currentUser.status === 'busy' ? 'bg-yellow-400' : 'bg-gray-400'
                )} />
              </div>
              <div>
                <h2 className="text-xl font-semibold">{currentUser.name}</h2>
                <p className="text-white/70 text-sm">你的当前状态</p>
                <div className="flex items-center gap-4 mt-2 text-sm text-white/80">
                  <span className="flex items-center gap-1">
                    <Clock className="w-4 h-4" />
                    {currentUser.availableHours}
                  </span>
                  <span className="flex items-center gap-1">
                    <Globe className="w-4 h-4" />
                    {currentUser.timezone}
                  </span>
                </div>
              </div>
            </div>
            <div className="text-right">
              <div className="grid grid-cols-3 gap-4">
                <div className="text-center">
                  <p className="text-2xl font-bold">{myDecisions.length}</p>
                  <p className="text-xs text-white/60">负责决策</p>
                </div>
                <div className="text-center">
                  <p className="text-2xl font-bold text-sage">{myDecisions.filter(d => d.status === 'completed').length}</p>
                  <p className="text-xs text-white/60">已完成</p>
                </div>
                <div className="text-center">
                  <p className="text-2xl font-bold text-red-400">{myDecisions.filter(d => d.status === 'overdue').length}</p>
                  <p className="text-xs text-white/60">已逾期</p>
                </div>
              </div>
            </div>
          </div>
          <div className="mt-4 pt-4 border-t border-white/10">
            <p className="text-sm text-white/70 mb-1">当前专注于</p>
            <p className="font-medium">{currentUser.currentFocus}</p>
          </div>
        </div>
      )}

      <div className="grid grid-cols-4 gap-4 animate-fadeIn" style={{ animationDelay: '80ms' }}>
        <div className="bg-white rounded-xl border border-neutral-200 p-4 shadow-sm flex items-center gap-3">
          <div className="p-2 bg-blue-50 rounded-lg">
            <Users2 className="w-5 h-5 text-blue-600" />
          </div>
          <div>
            <p className="text-2xl font-bold text-deep-navy">{stats.total}</p>
            <p className="text-xs text-neutral-500">团队成员</p>
          </div>
        </div>
        <div className="bg-white rounded-xl border border-neutral-200 p-4 shadow-sm flex items-center gap-3">
          <div className="p-2 bg-green-50 rounded-lg">
            <div className="w-5 h-5 rounded-full bg-green-500 animate-pulse" />
          </div>
          <div>
            <p className="text-2xl font-bold text-green-600">{stats.online}</p>
            <p className="text-xs text-neutral-500">在线</p>
          </div>
        </div>
        <div className="bg-white rounded-xl border border-neutral-200 p-4 shadow-sm flex items-center gap-3">
          <div className="p-2 bg-yellow-50 rounded-lg">
            <div className="w-5 h-5 rounded-full bg-yellow-500" />
          </div>
          <div>
            <p className="text-2xl font-bold text-yellow-600">{stats.busy}</p>
            <p className="text-xs text-neutral-500">忙碌中</p>
          </div>
        </div>
        <div className="bg-white rounded-xl border border-neutral-200 p-4 shadow-sm flex items-center gap-3">
          <div className="p-2 bg-gray-50 rounded-lg">
            <Globe className="w-5 h-5 text-gray-500" />
          </div>
          <div>
            <p className="text-2xl font-bold text-gray-600">{timezones.length}</p>
            <p className="text-xs text-neutral-500">时区分布</p>
          </div>
        </div>
      </div>

      <div className="flex items-center justify-between gap-4 animate-fadeIn" style={{ animationDelay: '100ms' }}>
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-neutral-400" />
          <input
            type="text"
            placeholder="搜索成员..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-10 pr-4 py-2 text-sm border border-neutral-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
          />
        </div>
        <div className="flex gap-1 bg-neutral-100 rounded-lg p-1">
          {Object.entries(statusLabels).map(([key, label]) => (
            <button
              key={key}
              onClick={() => setStatusFilter(key as StatusFilter)}
              className={cn(
                'px-4 py-1.5 text-sm rounded-md transition-colors',
                statusFilter === key ? 'bg-white text-primary shadow-sm' : 'text-neutral-500 hover:text-neutral-700'
              )}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {filteredUsers.map((user, idx) => (
          <MemberCard
            key={user.id}
            member={user}
            delay={150 + idx * 50}
          />
        ))}
      </div>

      {filteredUsers.length === 0 && (
        <div className="text-center py-12 text-neutral-400">
          <Users2 className="w-12 h-12 mx-auto mb-3 opacity-50" />
          <p className="text-lg">未找到成员</p>
          <p className="text-sm mt-1">尝试调整筛选条件</p>
        </div>
      )}

      <div className="bg-neutral-50 rounded-xl p-6 border border-neutral-200 animate-fadeIn" style={{ animationDelay: '200ms' }}>
        <h3 className="font-semibold text-neutral-900 mb-4">时区分布</h3>
        <div className="space-y-3">
          {timezones.map(tz => {
            const tzUsers = users.filter(u => u.timezone === tz);
            const percentage = (tzUsers.length / users.length) * 100;
            return (
              <div key={tz} className="flex items-center gap-3">
                <span className="text-sm text-neutral-600 w-40">{tz}</span>
                <div className="flex-1 h-6 bg-neutral-200 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-primary/60 rounded-full transition-all duration-500 flex items-center justify-end pr-2"
                    style={{ width: `${percentage}%` }}
                  >
                    {percentage > 15 && (
                      <span className="text-xs text-white font-medium">{tzUsers.length} 人</span>
                    )}
                  </div>
                </div>
                {percentage <= 15 && (
                  <span className="text-sm text-neutral-500 w-12">{tzUsers.length} 人</span>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};

export default TeamStatus;
