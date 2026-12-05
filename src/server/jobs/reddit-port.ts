// Devvit implementation of the daily job's Reddit calls: create the island post, sticky the thread,
// set tier flair. Also the server-side random secret for the Old Captain (DAY-1.12).
import { randomUUID } from 'node:crypto';
import { context, reddit, settings } from '@devvit/web/server';
import { isT1, isT3 } from '@devvit/web/shared';
import type { DailyPort } from '../services/daily.ts';

export const redditPort: DailyPort = {
  createPost: async (title, postData) => {
    const post = await reddit.submitCustomPost({
      subredditName: context.subredditName,
      title,
      entry: 'default',
      postData,
    });
    return post.id;
  },
  postComment: async (postId, text) => {
    if (!isT3(postId)) throw new Error(`not a post id: ${postId}`);
    const comment = await reddit.submitComment({
      id: postId,
      text,
      runAs: 'APP',
    });
    // The job stores the id before it calls pin, so a failed sticky can't lose it (DAY-1.11).
    return { id: comment.id, pin: () => comment.distinguish(true) };
  },
  crewGoal: async () => (await settings.get<number>('crewGoal')) ?? 50,
  replies: async (commentId) => {
    if (!isT1(commentId)) return [];
    const comment = await reddit.getCommentById(commentId);
    const list = await comment.replies.all();
    return list.slice(0, 500).map((r) => ({
      id: r.id,
      author: r.authorName,
      body: r.body,
      score: r.score,
      removed: r.removed,
    }));
  },
  setFlairs: async (rows) => {
    await reddit.setUserFlairBatch(context.subredditName, rows);
  },
  newSecret: () => randomUUID(),
};
