import type { Decision, Post, Topic, WeeklyReport, ProjectWeeklyData, User } from '../shared/types';
import { getWeekRange } from './dateUtils';

export const generateWeeklyReport = (
  decisions: Decision[],
  posts: Post[],
  topics: Topic[],
  topicsCreated: number,
  topicsResolved: number,
  selectedProjects?: string[]
): WeeklyReport => {
  const { start, end } = getWeekRange();
  const weekStart = start.toISOString();
  const weekEnd = end.toISOString();

  const weekDecisions = decisions.filter(d => {
    const date = new Date(d.createdAt);
    return date >= start && date <= end;
  });

  const weekPosts = posts.filter(p => {
    const date = new Date(p.createdAt);
    return date >= start && date <= end;
  });

  const weekTopics = topics.filter(t => {
    const date = new Date(t.createdAt);
    return date >= start && date <= end;
  });

  const weekTopicsResolved = topics.filter(t => {
    return t.status === 'resolved' && new Date(t.lastActivityAt) >= start && new Date(t.lastActivityAt) <= end;
  });

  const newOverdueDecisions = decisions.filter(d => {
    if (d.status !== 'overdue') return false;
    const deadline = new Date(d.deadline);
    return deadline >= start && deadline <= end;
  });

  const allOverdueDecisions = decisions.filter(d => d.status === 'overdue');

  let allProjects = new Set<string>();
  weekPosts.forEach(p => allProjects.add(p.project));
  weekDecisions.forEach(d => allProjects.add(d.project));
  weekTopics.forEach(t => allProjects.add(t.project));
  newOverdueDecisions.forEach(d => allProjects.add(d.project));
  allOverdueDecisions.forEach(d => allProjects.add(d.project));

  let projectNames = Array.from(allProjects);
  if (selectedProjects && selectedProjects.length > 0) {
    projectNames = projectNames.filter(p => selectedProjects.includes(p));
  }

  const projects: Record<string, ProjectWeeklyData> = {};
  projectNames.forEach(project => {
    projects[project] = {
      posts: weekPosts.filter(p => p.project === project),
      topics: weekTopicsResolved.filter(t => t.project === project),
      decisions: weekDecisions.filter(d => d.project === project),
      newOverdueDecisions: newOverdueDecisions.filter(d => d.project === project),
      allOverdueDecisions: allOverdueDecisions.filter(d => d.project === project),
    };
  });

  const topPicks = weekDecisions
    .filter(d => d.isFavorite)
    .map(d => ({
      id: d.id,
      title: d.title,
      summary: d.conclusion,
      project: d.project,
      createdAt: d.createdAt,
    }))
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

  return {
    weekRange: `${start.toLocaleDateString('zh-CN')} - ${end.toLocaleDateString('zh-CN')}`,
    weekStart,
    weekEnd,
    totalPosts: weekPosts.length,
    newTopics: topicsCreated,
    resolvedTopics: topicsResolved,
    totalDecisions: weekDecisions.length,
    totalOverdue: allOverdueDecisions.length,
    projects,
    topPicks,
  };
};

export const buildExportMarkdown = (
  report: WeeklyReport,
  users: User[]
): string => {
  const lines: string[] = [];

  lines.push(`# 周报 ${report.weekRange}`);
  lines.push('');

  if (report.topPicks.length > 0) {
    lines.push(`## ⭐ 本周重要结论`);
    lines.push('');
    report.topPicks.forEach(pick => {
      lines.push(`### ${pick.title}`);
      lines.push(`- **项目**：${pick.project}`);
      lines.push(`- **摘要**：${pick.summary}`);
      lines.push('');
    });
  }

  Object.entries(report.projects).forEach(([projectName, data]) => {
    lines.push(`## ${projectName}`);
    lines.push('');

    if (data.posts.length > 0) {
      lines.push(`### 📝 本周动态`);
      data.posts.forEach(post => {
        const author = users.find(u => u.id === post.userId);
        const date = new Date(post.createdAt).toLocaleDateString('zh-CN');
        lines.push(`- **[${date}] ${author?.name}** (${post.priority}): ${post.content}`);
      });
      lines.push('');
    }

    if (data.topics.length > 0) {
      lines.push(`### 💬 议题进展`);
      data.topics.forEach(topic => {
        const totalVotes = topic.options.reduce((sum, opt) => sum + opt.votes.length, 0);
        lines.push(`- **${topic.title}** (${totalVotes} 票, ${topic.status})`);
      });
      lines.push('');
    }

    if (data.decisions.length > 0) {
      lines.push(`### ✅ 形成的决策`);
      data.decisions.forEach(decision => {
        const owner = users.find(u => u.id === decision.ownerId);
        const deadline = new Date(decision.deadline).toLocaleDateString('zh-CN');
        lines.push(`- **${decision.title}** (负责人: ${owner?.name}, 截止: ${deadline})`);
        lines.push(`  ${decision.conclusion}`);
      });
      lines.push('');
    }

    if (data.newOverdueDecisions.length > 0) {
      lines.push(`### 🚨 本周新逾期`);
      data.newOverdueDecisions.forEach(decision => {
        const owner = users.find(u => u.id === decision.ownerId);
        const daysOverdue = Math.floor((Date.now() - new Date(decision.deadline).getTime()) / (1000 * 60 * 60 * 24));
        lines.push(`- **${decision.title}** (负责人: ${owner?.name}, 逾期 ${daysOverdue} 天)`);
      });
      lines.push('');
    }

    if (data.allOverdueDecisions.length > 0) {
      lines.push(`### ⚠️ 仍未处理的历史逾期`);
      data.allOverdueDecisions.forEach(decision => {
        const owner = users.find(u => u.id === decision.ownerId);
        const daysOverdue = Math.floor((Date.now() - new Date(decision.deadline).getTime()) / (1000 * 60 * 60 * 24));
        lines.push(`- **${decision.title}** (负责人: ${owner?.name}, 逾期 ${daysOverdue} 天)`);
      });
      lines.push('');
    }

    if (data.posts.length === 0 && data.topics.length === 0 &&
        data.decisions.length === 0 && data.newOverdueDecisions.length === 0 &&
        data.allOverdueDecisions.length === 0) {
      lines.push(`*本周该项目暂无更新*`);
      lines.push('');
    }
  });

  lines.push(`## 本周数据概览`);
  lines.push('');
  lines.push(`| 指标 | 数量 |`);
  lines.push(`|------|------|`);
  lines.push(`| 新动态 | ${report.totalPosts} |`);
  lines.push(`| 新议题 | ${report.newTopics} |`);
  lines.push(`| 已决议 | ${report.resolvedTopics} |`);
  lines.push(`| 逾期决策 | ${report.totalOverdue} |`);
  lines.push('');

  return lines.join('\n');
};
