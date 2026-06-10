import type { Decision, Post, Topic, WeeklyReport, ProjectWeeklyData } from '../shared/types';
import { getWeekRange } from './dateUtils';

export const generateWeeklyReport = (
  decisions: Decision[],
  posts: Post[],
  topics: Topic[],
  topicsCreated: number,
  topicsResolved: number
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

  const allProjects = new Set<string>();
  weekPosts.forEach(p => allProjects.add(p.project));
  weekDecisions.forEach(d => allProjects.add(d.project));
  weekTopics.forEach(t => allProjects.add(t.project));

  const projectData: ProjectWeeklyData[] = Array.from(allProjects).map(project => ({
    project,
    posts: weekPosts.filter(p => p.project === project),
    topicsOpen: weekTopics.filter(t => t.project === project && t.status !== 'resolved'),
    topicsResolved: weekTopicsResolved.filter(t => t.project === project),
    decisions: weekDecisions.filter(d => d.project === project),
    overdueDecisions: decisions.filter(d => d.project === project && d.status === 'overdue'),
  }));

  const favoriteDecisions = weekDecisions
    .filter(d => d.isFavorite)
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

  const summary = buildSummary(
    weekPosts.length,
    weekDecisions.length,
    topicsCreated,
    topicsResolved,
    projectData,
    favoriteDecisions
  );

  return {
    weekStart,
    weekEnd,
    decisions: weekDecisions,
    posts: weekPosts,
    topicsCreated,
    topicsResolved,
    favoriteDecisions,
    projectData,
    summary,
  };
};

const buildSummary = (
  postCount: number,
  decisionCount: number,
  topicsCreated: number,
  topicsResolved: number,
  projectData: ProjectWeeklyData[],
  favoriteDecisions: Decision[]
): string => {
  const lines: string[] = [];

  lines.push(`## 本周概览`);
  lines.push(``);
  lines.push(`- **发布动态**: ${postCount} 条`);
  lines.push(`- **形成决策**: ${decisionCount} 项`);
  lines.push(`- **新提议题**: ${topicsCreated} 个`);
  lines.push(`- **已决议题**: ${topicsResolved} 个`);
  lines.push(``);

  if (favoriteDecisions.length > 0) {
    lines.push(`## ⭐ 收藏的重要结论`);
    lines.push(``);
    favoriteDecisions.forEach(d => {
      lines.push(`- **${d.title}**：${d.conclusion.slice(0, 80)}${d.conclusion.length > 80 ? '...' : ''}`);
    });
    lines.push(``);
  }

  if (projectData.length > 0) {
    lines.push(`## 项目维度`);
    lines.push(``);
    projectData.forEach(pd => {
      lines.push(`### ${pd.project}`);
      if (pd.posts.length > 0) {
        lines.push(`- 本周动态：${pd.posts.length} 条`);
      }
      if (pd.topicsOpen.length > 0) {
        lines.push(`- 讨论中议题：${pd.topicsOpen.length} 个`);
      }
      if (pd.topicsResolved.length > 0) {
        lines.push(`- 已决议题：${pd.topicsResolved.length} 个`);
      }
      if (pd.decisions.length > 0) {
        lines.push(`- 形成决策：${pd.decisions.length} 项`);
      }
      if (pd.overdueDecisions.length > 0) {
        lines.push(`- ⚠️ 逾期事项：${pd.overdueDecisions.length} 项`);
      }
      lines.push(``);
    });
  }

  return lines.join('\n');
};
