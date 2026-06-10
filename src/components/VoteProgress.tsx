import React from 'react';
import type { TopicOption } from '../shared/types';

interface VoteProgressProps {
  options: TopicOption[];
  selectedIndex?: number;
  onVote?: (index: number) => void;
  disabled?: boolean;
}

export const VoteProgress: React.FC<VoteProgressProps> = ({
  options,
  selectedIndex,
  onVote,
  disabled,
}) => {
  const totalVotes = options.reduce((sum, opt) => sum + opt.votes.length, 0);

  return (
    <div className="space-y-2">
      {options.map((option, index) => {
        const percentage = totalVotes > 0 ? (option.votes.length / totalVotes) * 100 : 0;
        const isSelected = selectedIndex === index;
        const hasVoted = option.votes.length > 0;

        return (
          <button
            key={index}
            onClick={() => !disabled && onVote?.(index)}
            disabled={disabled}
            className={`w-full text-left rounded-lg border transition-all duration-200 overflow-hidden ${
              isSelected
                ? 'border-primary ring-2 ring-primary/20'
                : 'border-neutral-200 hover:border-primary/50'
            } ${disabled ? 'cursor-not-allowed opacity-75' : 'cursor-pointer'}`}
          >
            <div className="relative p-3">
              <div
                className="absolute inset-0 bg-primary/10 transition-all duration-500 ease-out"
                style={{ width: `${percentage}%` }}
              />
              <div className="relative flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <div className={`w-4 h-4 rounded-full border-2 flex items-center justify-center ${
                    isSelected ? 'border-primary bg-primary' : 'border-neutral-300'
                  }`}>
                    {isSelected && (
                      <svg className="w-2.5 h-2.5 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3}>
                        <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                      </svg>
                    )}
                  </div>
                  <span className="text-sm font-medium text-neutral-800">{option.text}</span>
                </div>
                <div className="flex items-center gap-2">
                  {hasVoted && (
                    <span className="text-xs text-neutral-500">
                      {option.votes.length} 票
                    </span>
                  )}
                  <span className="text-sm font-semibold text-primary">
                    {percentage.toFixed(0)}%
                  </span>
                </div>
              </div>
            </div>
          </button>
        );
      })}
      <div className="text-xs text-neutral-500 text-right">
        共 {totalVotes} 票
      </div>
    </div>
  );
};
