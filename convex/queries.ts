import { mutation, query } from './_generated/server';
import { v } from 'convex/values';

export const createQuery = mutation({
  args: {
    senderId: v.id('users'),
    subject: v.string(),
    message: v.string(),
    senderRole: v.union(v.literal('admin'), v.literal('hr')),
  },
  handler: async (ctx, args) => {
    const queryId = await ctx.db.insert('queries', {
      ...args,
      status: 'open',
      createdAt: Date.now(),
      updatedAt: Date.now(),
    });

    const recipientRole = args.senderRole === 'admin' ? 'hr' : 'admin';
    const recipients = await ctx.db
      .query('users')
      .filter((q) => q.eq(q.field('role'), recipientRole))
      .collect();

    for (const recipient of recipients) {
      await ctx.db.insert('notifications', {
        userId: recipient._id,
        title: 'New Query Received',
        message: `New query: ${args.subject}`,
        type: 'query_received',
        relatedId: queryId,
        isRead: false,
        createdAt: Date.now(),
      });
    }

    return queryId;
  },
});

export const getQueriesForUser = query({
  args: { userId: v.id('users') },
  handler: async (ctx, args) => {
    const user = await ctx.db.get(args.userId);
    if (!user) return [];

    if (user.role === 'admin') {
      return await ctx.db.query('queries').order('desc').collect();
    } else {
      const sentQueries = await ctx.db
        .query('queries')
        .filter((q) => q.eq(q.field('senderId'), args.userId))
        .collect();

      const receivedQueries = await ctx.db
        .query('queries')
        .filter((q) => q.neq(q.field('senderId'), args.userId))
        .collect();

      return [...sentQueries, ...receivedQueries].sort((a, b) => b.createdAt - a.createdAt);
    }
  },
});

export const replyToQuery = mutation({
  args: {
    queryId: v.id('queries'),
    senderId: v.id('users'),
    message: v.string(),
    senderRole: v.union(v.literal('admin'), v.literal('hr')),
  },
  handler: async (ctx, args) => {
    const replyId = await ctx.db.insert('queryReplies', {
      queryId: args.queryId,
      senderId: args.senderId,
      message: args.message,
      senderRole: args.senderRole,
      createdAt: Date.now(),
    });

    // Update query status and timestamp
    await ctx.db.patch(args.queryId, {
      updatedAt: Date.now(),
    });

    // Get original query to notify sender
    const query = await ctx.db.get(args.queryId);
    if (query && query.senderId !== args.senderId) {
      await ctx.db.insert('notifications', {
        userId: query.senderId,
        title: 'Query Reply Received',
        message: `New reply to: ${query.subject}`,
        type: 'query_reply',
        relatedId: args.queryId,
        isRead: false,
        createdAt: Date.now(),
      });
    }

    return replyId;
  },
});

export const getQueryReplies = query({
  args: { queryId: v.id('queries') },
  handler: async (ctx, args) => {
    return await ctx.db
      .query('queryReplies')
      .filter((q) => q.eq(q.field('queryId'), args.queryId))
      .order('asc')
      .collect();
  },
});

export const markQueryAsClosed = mutation({
  args: { queryId: v.id('queries') },
  handler: async (ctx, args) => {
    await ctx.db.patch(args.queryId, {
      status: 'closed',
      updatedAt: Date.now(),
    });
    return args.queryId;
  },
});
