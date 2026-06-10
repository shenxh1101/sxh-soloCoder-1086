import React, { useState } from 'react';
import type { User } from '../shared/types';
import { Clock, Globe, Edit2, Check, X } from 'lucide-react';
import { useStore } from '../store/useStore';
import { cn } from '../lib/utils';

interface MemberCardProps {
  member: User;
  delay?: number;
}

const statusConfig = {
  online: { label: '在线', color: 'bg-green-400', textColor: 'text-green-700' },
  busy: { label: '忙碌', color: 'bg-yellow-400', textColor: 'text-yellow-700' },
  offline: { label: '离线', color: 'bg-gray-400', textColor: 'text-gray-500' },
};

export const MemberCard: React.FC<MemberCardProps> = ({ member, delay = 0 }) => {
  const [isEditing, setIsEditing] = useState(false);
  const [focusText, setFocusText] = useState(member.currentFocus);
  
  const currentUserId = useStore(state => state.currentUserId);
  const updateCurrentUserFocus = useStore(state => state.updateCurrentUserFocus);
  
  const isCurrentUser = member.id === currentUserId;
  const status = statusConfig[member.status];

  const handleSave = () => {
    if (isCurrentUser) {
      updateCurrentUserFocus(focusText.trim());
    }
    setIsEditing(false);
  };

  const handleCancel = () => {
    setFocusText(member.currentFocus);
    setIsEditing(false);
  };

  return (
    <div
      className="bg-white rounded-xl border border-neutral-200 p-5 shadow-sm hover:shadow-md transition-all duration-200 animate-fadeIn group"
      style={{ animationDelay: `${delay}ms` }}
    >
      <div className="flex items-start gap-4">
        <div className="relative flex-shrink-0">
          <img
            src={member.avatar}
            alt={member.name}
            className={cn(
              'w-14 h-14 rounded-full object-cover border-2 transition-all',
              member.status === 'online' ? 'border-green-200' :
              member.status === 'busy' ? 'border-yellow-200' : 'border-gray-200'
            )}
          />
          <div className={cn(
            'absolute bottom-0 right-0 w-4 h-4 rounded-full border-2 border-white animate-pulse',
            status.color
          )} />
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 mb-1">
            <h3 className="font-semibold text-neutral-900">{member.name}</h3>
            {member.role === 'admin' && (
              <span className="px-2 py-0.5 text-xs font-medium bg-deep-navy/10 text-deep-navy rounded">
                管理员
              </span>
            )}
            <span className={cn('text-xs font-medium', status.textColor)}>
              {status.label}
            </span>
          </div>

          {isEditing ? (
            <div className="space-y-2">
              <input
                type="text"
                value={focusText}
                onChange={(e) => setFocusText(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-neutral-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
                autoFocus
              />
              <div className="flex gap-2">
                <button
                  onClick={handleSave}
                  className="p-1.5 text-sage-600 hover:bg-sage-50 rounded transition-colors"
                >
                  <Check className="w-4 h-4" />
                </button>
                <button
                  onClick={handleCancel}
                  className="p-1.5 text-red-500 hover:bg-red-50 rounded transition-colors"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>
          ) : (
            <div className="group/item">
              <p className="text-sm text-neutral-600 mb-2 flex items-center gap-1">
                <span className="font-medium text-neutral-500">专注于：</span>
                {member.currentFocus}
                {isCurrentUser && (
                  <button
                    onClick={() => setIsEditing(true)}
                    className="opacity-0 group-hover/item:opacity-100 p-1 text-neutral-400 hover:text-primary transition-all"
                  >
                    <Edit2 className="w-3.5 h-3.5" />
                  </button>
                )}
              </p>
            </div>
          )}

          <div className="flex items-center gap-4 text-xs text-neutral-500">
            <span className="flex items-center gap-1">
              <Clock className="w-3.5 h-3.5" />
              {member.availableHours}
            </span>
            <span className="flex items-center gap-1">
              <Globe className="w-3.5 h-3.5" />
              {member.timezone}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};
