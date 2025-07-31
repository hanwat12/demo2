import { mutation, query } from './_generated/server';
import { v } from 'convex/values';

export const submitFeedback = mutation({
  args: {
    name: v.string(),
    role: v.string(),
    message: v.string(),
    submittedBy: v.id('users'),
  },
  handler: async (ctx, args) => {
    const feedbackId = await ctx.db.insert('feedback', {
      ...args,
      createdAt: Date.now(),
    });

    // Notify admin about new feedback
    const adminUser = await ctx.db
      .query('users')
      .filter((q) => q.eq(q.field('role'), 'admin'))
      .first();

    if (adminUser) {
      await ctx.db.insert('notifications', {
        userId: adminUser._id,
        title: 'New Feedback Received',
        message: `New feedback from ${args.name} (${args.role})`,
        type: 'query_received',
        relatedId: feedbackId,
        isRead: false,
        createdAt: Date.now(),
      });
    }

    return feedbackId;
  },
});

export const getAllFeedback = query({
  handler: async (ctx) => {
    return await ctx.db.query('feedback').order('desc').collect();
  },
});

export const getFeedbackById = query({
  args: { feedbackId: v.id('feedback') },
  handler: async (ctx, args) => {
    return await ctx.db.get(args.feedbackId);
  },
});

export const deleteFeedback = mutation({
  args: { feedbackId: v.id('feedback') },
  handler: async (ctx, args) => {
    await ctx.db.delete(args.feedbackId);
    return args.feedbackId;
  },
});
