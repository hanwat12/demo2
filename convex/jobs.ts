import { mutation, query } from './_generated/server';
import { v } from 'convex/values';

export const createJob = mutation({
  args: {
    title: v.string(),
    description: v.string(),
    location: v.string(),
    role: v.optional(v.string()),
    department: v.string(),
    experienceRequired: v.number(),
    salaryMin: v.number(),
    salaryMax: v.number(),
    currency: v.optional(v.string()),
    requiredSkills: v.optional(v.array(v.string())),
    applicationDeadline: v.number(),
    closingDate: v.number(),
    postedBy: v.id('users'),
  },
  handler: async (ctx, args) => {
    const jobId = await ctx.db.insert('jobs', {
      ...args,
      role: args.role || args.title,
      status: 'active',
      createdAt: Date.now(),
    });

    // Notify all HR users about new job posting
    const hrUsers = await ctx.db
      .query('users')
      .filter((q) => q.eq(q.field('role'), 'hr'))
      .collect();

    for (const hr of hrUsers) {
      await ctx.db.insert('notifications', {
        userId: hr._id,
        title: 'New Job Posted',
        message: `A new ${args.title} position has been posted.`,
        type: 'candidate_uploaded',
        relatedId: jobId,
        isRead: false,
        createdAt: Date.now(),
      });
    }

    return jobId;
  },
});

export const getAllJobs = query({
  handler: async (ctx) => {
    const jobs = await ctx.db.query('jobs').order('desc').collect();

    const jobsWithPoster = await Promise.all(
      jobs.map(async (job) => {
        const poster = await ctx.db.get(job.postedBy);
        return {
          ...job,
          posterName: poster ? `${poster.firstName} ${poster.lastName}` : 'Unknown',
        };
      })
    );

    return jobsWithPoster;
  },
});

export const getJobById = query({
  args: { jobId: v.id('jobs') },
  handler: async (ctx, args) => {
    return await ctx.db.get(args.jobId);
  },
});

export const updateJob = mutation({
  args: {
    jobId: v.id('jobs'),
    title: v.optional(v.string()),
    description: v.optional(v.string()),
    location: v.optional(v.string()),
    department: v.optional(v.string()),
    experienceRequired: v.optional(v.number()),
    salaryMin: v.optional(v.number()),
    salaryMax: v.optional(v.number()),
    currency: v.optional(v.string()),
    requiredSkills: v.optional(v.array(v.string())),
    status: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const { jobId, ...updates } = args;
    await ctx.db.patch(jobId, updates);
    return jobId;
  },
});

export const deleteJob = mutation({
  args: { jobId: v.id('jobs') },
  handler: async (ctx, args) => {
    await ctx.db.delete(args.jobId);
    return args.jobId;
  },
});
