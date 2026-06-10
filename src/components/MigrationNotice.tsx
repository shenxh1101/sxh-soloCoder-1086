import React, { useState } from 'react';
import { useStore } from '../store/useStore';
import { projects } from '../utils/mockData';
import { AlertTriangle, X, ChevronDown, ChevronUp, Edit3 } from 'lucide-react';
import { cn } from '../lib/utils';

export const MigrationNotice: React.FC = () => {
  const migrationResult = useStore(state => state.migrationResult);
  const topics = useStore(state => state.topics);
  const decisions = useStore(state => state.decisions);
  const updateTopicProject = useStore(state => state.updateTopicProject);
  const updateDecisionProject = useStore(state => state.updateDecisionProject);
  const updateDecisionReminder = useStore(state => state.updateDecisionReminder);
  const dismissMigrationWarning = useStore(state => state.dismissMigrationWarning);

  const [expanded, setExpanded] = useState(false);
  const [editingTopicId, setEditingTopicId] = useState<string | null>(null);
  const [editingDecisionProjectId, setEditingDecisionProjectId] = useState<string | null>(null);
  const [editingDecisionReminderId, setEditingDecisionReminderId] = useState<string | null>(null);

  if (!migrationResult) return null;

  const totalIssues =
    migrationResult.topicsNeedProject.length +
    migrationResult.decisionsNeedProject.length +
    migrationResult.decisionsNeedReminder.length;

  if (totalIssues === 0) return null;

  return (
    <div className="mb-6 bg-yellow-50 border border-yellow-200 rounded-xl overflow-hidden animate-fadeIn">
      <div
        className="p-4 flex items-start justify-between cursor-pointer hover:bg-yellow-100/50 transition-colors"
        onClick={() => setExpanded(!expanded)}
      >
        <div className="flex items-start gap-3">
          <AlertTriangle className="w-5 h-5 text-yellow-600 flex-shrink-0 mt-0.5" />
          <div>
            <h3 className="font-medium text-yellow-800">部分数据需要补全</h3>
            <p className="text-sm text-yellow-600">
              检测到 {totalIssues} 条历史数据缺少项目分类或提醒时间，请补全以获得完整的功能体验。
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={(e) => {
              e.stopPropagation();
              dismissMigrationWarning();
            }}
            className="p-2 text-yellow-600 hover:bg-yellow-100 rounded-lg transition-colors"
            title="稍后处理"
          >
            <X className="w-4 h-4" />
          </button>
          {expanded ? (
            <ChevronUp className="w-5 h-5 text-yellow-600" />
          ) : (
            <ChevronDown className="w-5 h-5 text-yellow-600" />
          )}
        </div>
      </div>

      {expanded && (
        <div className="px-4 pb-4 space-y-4">
          {migrationResult.topicsNeedProject.length > 0 && (
            <div>
              <h4 className="text-sm font-medium text-yellow-800 mb-2">
                缺少项目分类的议题 ({migrationResult.topicsNeedProject.length})
              </h4>
              <div className="space-y-2">
                {migrationResult.topicsNeedProject.map(item => {
                  const topic = topics.find(t => t.id === item.id);
                  if (!topic) return null;
                  return (
                    <div
                      key={topic.id}
                      className="bg-white rounded-lg border border-yellow-200 p-3 flex items-center justify-between gap-3"
                    >
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium text-neutral-800 truncate">{topic.title}</p>
                        <p className="text-xs text-neutral-500">当前：未分类</p>
                      </div>
                      {editingTopicId === topic.id ? (
                        <select
                          autoFocus
                          onChange={(e) => {
                            updateTopicProject(topic.id, e.target.value);
                            setEditingTopicId(null);
                          }}
                          className="px-3 py-1.5 text-sm border border-neutral-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-primary/30"
                        >
                          {projects.filter(p => p !== '全部').map(p => (
                            <option key={p} value={p}>{p}</option>
                          ))}
                        </select>
                      ) : (
                        <button
                          onClick={() => setEditingTopicId(topic.id)}
                          className={cn(
                            'flex items-center gap-1 px-3 py-1.5 text-sm rounded-lg',
                            'text-primary hover:bg-primary/10 transition-colors'
                          )}
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                          设置项目
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {migrationResult.decisionsNeedProject.length > 0 && (
            <div>
              <h4 className="text-sm font-medium text-yellow-800 mb-2">
                缺少项目分类的决策 ({migrationResult.decisionsNeedProject.length})
              </h4>
              <div className="space-y-2">
                {migrationResult.decisionsNeedProject.map(item => {
                  const decision = decisions.find(d => d.id === item.id);
                  if (!decision) return null;
                  return (
                    <div
                      key={decision.id}
                      className="bg-white rounded-lg border border-yellow-200 p-3 flex items-center justify-between gap-3"
                    >
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium text-neutral-800 truncate">{decision.title}</p>
                        <p className="text-xs text-neutral-500">当前：未分类</p>
                      </div>
                      {editingDecisionProjectId === decision.id ? (
                        <select
                          autoFocus
                          onChange={(e) => {
                            updateDecisionProject(decision.id, e.target.value);
                            setEditingDecisionProjectId(null);
                          }}
                          className="px-3 py-1.5 text-sm border border-neutral-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-primary/30"
                        >
                          {projects.filter(p => p !== '全部').map(p => (
                            <option key={p} value={p}>{p}</option>
                          ))}
                        </select>
                      ) : (
                        <button
                          onClick={() => setEditingDecisionProjectId(decision.id)}
                          className={cn(
                            'flex items-center gap-1 px-3 py-1.5 text-sm rounded-lg',
                            'text-primary hover:bg-primary/10 transition-colors'
                          )}
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                          设置项目
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {migrationResult.decisionsNeedReminder.length > 0 && (
            <div>
              <h4 className="text-sm font-medium text-yellow-800 mb-2">
                缺少提醒时间的决策 ({migrationResult.decisionsNeedReminder.length})
              </h4>
              <div className="space-y-2">
                {migrationResult.decisionsNeedReminder.map(item => {
                  const decision = decisions.find(d => d.id === item.id);
                  if (!decision) return null;
                  return (
                    <div
                      key={decision.id}
                      className="bg-white rounded-lg border border-yellow-200 p-3 flex items-center justify-between gap-3"
                    >
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium text-neutral-800 truncate">{decision.title}</p>
                        <p className="text-xs text-neutral-500">
                          截止日期：{new Date(decision.deadline).toLocaleDateString('zh-CN')}
                        </p>
                      </div>
                      {editingDecisionReminderId === decision.id ? (
                        <input
                          type="datetime-local"
                          autoFocus
                          onChange={(e) => {
                            updateDecisionReminder(decision.id, e.target.value);
                            setEditingDecisionReminderId(null);
                          }}
                          className="px-3 py-1.5 text-sm border border-neutral-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-primary/30"
                        />
                      ) : (
                        <button
                          onClick={() => setEditingDecisionReminderId(decision.id)}
                          className={cn(
                            'flex items-center gap-1 px-3 py-1.5 text-sm rounded-lg',
                            'text-primary hover:bg-primary/10 transition-colors'
                          )}
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                          设置提醒
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
