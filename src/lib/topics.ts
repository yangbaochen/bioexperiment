import rawTopics from '../../data/topics/topics.json';

// 专题路径：一个专题由若干有序阶段组成，每步指向实验库中的一个实验。
// 新增专题只需往 data/topics/topics.json 加一条；status=planned 的专题只显示占位卡片。
export interface TopicStep {
  slug: string;
  note: string;
}

export interface TopicStage {
  name: string;
  goal: string;
  steps: TopicStep[];
}

export interface Topic {
  slug: string;
  title: string;
  subtitle: string;
  description: string;
  goal: string;
  status: 'active' | 'planned';
  stages: TopicStage[];
}

export const topics = rawTopics as unknown as Topic[];
export const activeTopics = topics.filter((t) => t.status === 'active');

export function getTopicBySlug(slug: string): Topic | undefined {
  return topics.find((t) => t.slug === slug);
}

export function topicStepCount(topic: Topic): number {
  return topic.stages.reduce((sum, stage) => sum + stage.steps.length, 0);
}

export function topicStepSlugs(topic: Topic): string[] {
  return topic.stages.flatMap((stage) => stage.steps.map((step) => step.slug));
}
