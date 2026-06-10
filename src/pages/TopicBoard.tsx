import React, { useState } from 'react';
import { TopicCard } from '../components/TopicCard';
import { useStore } from '../store/useStore';
import { projects } from '../utils/mockData';
import { Plus, AlertTriangle, Filter, X } from 'lucide-react';
import { cn } from '../lib/utils';

type StatusFilter = 'all' | 'open' | 'voting' | 'resolved' | 'stagnant';

const statusLabels: Record<StatusFilter, string> = {
  all: '全部',
  open: '讨论中',
  voting: '投票中',
  resolved: '已决议',
  stagnant: '停滞',
};

const TopicBoard: React.FC = () => {
  const [showCreate, setShowCreate] = useState(false);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [selectedProject, setSelectedProject] = useState('产品规划');
  const [options, setOptions] = useState(['', '']);
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');

  const topics = useStore(state => state.topics);
  const users = useStore(state => state.users);
  const comments = useStore(state => state.comments);
  const addTopic = useStore(state => state.addTopic);

  const handleAddOption = () => {
    if (options.length < 5) {
      setOptions([...options, '']);
    }
  };

  const handleRemoveOption = (index: number) => {
    if (options.length > 2) {
      setOptions(options.filter((_, i) => i !== index));
    }
  };

  const handleOptionChange = (index: number, value: string) => {
    const newOptions = [...options];
    newOptions[index] = value;
    setOptions(newOptions);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const validOptions = options.filter(o => o.trim());
    if (title.trim() && description.trim() && validOptions.length >= 2) {
      addTopic(title.trim(), description.trim(), selectedProject, validOptions);
      setShowCreate(false);
      setTitle('');
      setDescription('');
      setSelectedProject('产品规划');
      setOptions(['', '']);
    }
  };

  const filteredTopics = topics
    .filter(topic => statusFilter === 'all' || topic.status === statusFilter)
    .sort((a, b) => {
      if (a.status === 'stagnant' && b.status !== 'stagnant') return -1;
      if (b.status === 'stagnant' && a.status !== 'stagnant') return 1;
      return new Date(b.lastActivityAt).getTime() - new Date(a.lastActivityAt).getTime();
    });

  const stagnantTopics = topics.filter(t => t.status === 'stagnant').length;
  const topicColumns = {
    open: filteredTopics.filter(t => t.status === 'open'),
    voting: filteredTopics.filter(t => t.status === 'voting'),
    resolved: filteredTopics.filter(t => t.status === 'resolved'),
    stagnant: filteredTopics.filter(t => t.status === 'stagnant'),
  };

  return (
    <div className="space-y-6">
      <div className="flex items-start justify-between animate-fadeIn">
        <div>
          <h1 className="text-3xl font-serif font-bold text-deep-navy mb-2">议题板</h1>
          <p className="text-neutral-500">提出议题，集体讨论，民主决策</p>
        </div>
        <button
          onClick={() => setShowCreate(true)}
          className="inline-flex items-center gap-2 px-5 py-2.5 bg-primary text-white rounded-lg font-medium hover:bg-primary/90 transition-all shadow-sm hover:shadow-md"
        >
          <Plus className="w-4 h-4" />
          创建议题
        </button>
      </div>

      {stagnantTopics > 0 && (
        <div className="flex items-center gap-3 p-4 bg-red-50 border border-red-200 rounded-xl text-red-700 animate-fadeIn" style={{ animationDelay: '50ms' }}>
          <AlertTriangle className="w-5 h-5 flex-shrink-0" />
          <div className="flex-1">
            <p className="font-medium">{stagnantTopics} 个议题长时间未响应</p>
            <p className="text-sm text-red-600">建议尽快跟进或关闭，避免信息堆积</p>
          </div>
          <button
            onClick={() => setStatusFilter('stagnant')}
            className="px-4 py-1.5 text-sm bg-red-100 hover:bg-red-200 rounded-lg transition-colors"
          >
            查看
          </button>
        </div>
      )}

      {showCreate && (
        <div className="bg-white rounded-xl border border-neutral-200 p-6 shadow-lg animate-fadeIn" style={{ animationDelay: '80ms' }}>
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-xl font-semibold text-deep-navy">创建新议题</h2>
            <button
              onClick={() => setShowCreate(false)}
              className="p-2 text-neutral-400 hover:text-neutral-600 hover:bg-neutral-100 rounded-lg transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-neutral-700 mb-1">议题标题</label>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="简明扼要地描述需要讨论的问题"
                className="w-full px-4 py-2.5 border border-neutral-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
              />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-neutral-700 mb-1">所属项目</label>
                <select
                  value={selectedProject}
                  onChange={(e) => setSelectedProject(e.target.value)}
                  className="w-full px-4 py-2.5 border border-neutral-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary bg-white"
                >
                  {projects.filter(p => p !== '全部').map(project => (
                    <option key={project} value={project}>{project}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-neutral-700 mb-1">详细描述</label>
                <textarea
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="背景信息、讨论目标、参考资料等..."
                  rows={2}
                  className="w-full px-4 py-2.5 border border-neutral-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary resize-none"
                />
              </div>
            </div>
            <div>
              <label className="block text-sm font-medium text-neutral-700 mb-2">投票选项</label>
              <div className="space-y-2">
                {options.map((option, index) => (
                  <div key={index} className="flex gap-2">
                    <input
                      type="text"
                      value={option}
                      onChange={(e) => handleOptionChange(index, e.target.value)}
                      placeholder={`选项 ${index + 1}`}
                      className="flex-1 px-4 py-2 border border-neutral-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
                    />
                    {options.length > 2 && (
                      <button
                        type="button"
                        onClick={() => handleRemoveOption(index)}
                        className="p-2 text-neutral-400 hover:text-red-500 hover:bg-red-50 rounded-lg transition-colors"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                ))}
              </div>
              {options.length < 5 && (
                <button
                  type="button"
                  onClick={handleAddOption}
                  className="mt-2 text-sm text-primary hover:text-primary/80 font-medium"
                >
                  + 添加选项
                </button>
              )}
            </div>
            <div className="flex justify-end gap-3 pt-4">
              <button
                type="button"
                onClick={() => setShowCreate(false)}
                className="px-5 py-2.5 border border-neutral-200 text-neutral-600 rounded-lg font-medium hover:bg-neutral-50 transition-colors"
              >
                取消
              </button>
              <button
                type="submit"
                disabled={!title.trim() || !description.trim() || options.filter(o => o.trim()).length < 2}
                className="px-5 py-2.5 bg-primary text-white rounded-lg font-medium hover:bg-primary/90 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
              >
                创建议题
              </button>
            </div>
          </form>
        </div>
      )}

      <div className="flex items-center gap-2 animate-fadeIn" style={{ animationDelay: '100ms' }}>
        <Filter className="w-4 h-4 text-neutral-400" />
        <div className="flex gap-2">
          {Object.entries(statusLabels).map(([key, label]) => (
            <button
              key={key}
              onClick={() => setStatusFilter(key as StatusFilter)}
              className={cn(
                'px-4 py-1.5 text-sm rounded-full border transition-all',
                statusFilter === key
                  ? 'bg-primary text-white border-primary'
                  : 'border-neutral-200 text-neutral-600 hover:border-primary/50'
              )}
            >
              {label}
              <span className="ml-1 text-xs opacity-70">
                ({key === 'all' ? topics.length : topicColumns[key as keyof typeof topicColumns].length})
              </span>
            </button>
          ))}
        </div>
      </div>

      {statusFilter === 'all' ? (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {(['open', 'voting', 'stagnant', 'resolved'] as const).map((status, colIdx) => (
            <div key={status} className="space-y-4">
              <h3 className="text-sm font-semibold text-neutral-500 uppercase tracking-wide flex items-center gap-2">
                {statusLabels[status]}
                <span className="text-xs font-normal">({topicColumns[status].length})</span>
              </h3>
              <div className="space-y-4">
                {topicColumns[status].map((topic, idx) => (
                  <TopicCard
                    key={topic.id}
                    topic={topic}
                    author={users.find(u => u.id === topic.userId)}
                    comments={comments}
                    delay={150 + colIdx * 100 + idx * 50}
                  />
                ))}
                {topicColumns[status].length === 0 && (
                  <div className="text-center py-8 text-neutral-400 text-sm bg-neutral-50 rounded-xl border border-dashed border-neutral-200">
                    暂无{statusLabels[status]}的议题
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="space-y-4">
          {filteredTopics.map((topic, idx) => (
            <TopicCard
              key={topic.id}
              topic={topic}
              author={users.find(u => u.id === topic.userId)}
              comments={comments}
              delay={150 + idx * 50}
            />
          ))}
          {filteredTopics.length === 0 && (
            <div className="text-center py-12 text-neutral-400">
              <p className="text-lg">暂无议题</p>
              <p className="text-sm mt-1">创建第一个议题开始讨论</p>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default TopicBoard;
