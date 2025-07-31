import { mutation, query } from './_generated/server';
import { v } from 'convex/values';

export const scheduleInterview = mutation({
  args: {
    candidateId: v.id('candidates'),
    jobId: v.id('jobs'),
    hrId: v.id('users'),
    adminId: v.id('users'),
    interviewDate: v.number(),
    interviewTime: v.string(),
    location: v.optional(v.string()),
    notes: v.optional(v.string()),
    scheduledBy: v.id('users'),
  },
  handler: async (ctx, args) => {
    const interviewId = await ctx.db.insert('interviews', {
      ...args,
      status: 'scheduled',
      createdAt: Date.now(),
    });

    // Update candidate status to interviewed
    await ctx.db.patch(args.candidateId, {
      status: 'interviewed',
    });

    // Notify HR about interview scheduling
    await ctx.db.insert('notifications', {
      userId: args.hrId,
      title: 'Interview Scheduled',
      message: `Interview scheduled for ${new Date(args.interviewDate).toLocaleDateString()}`,
      type: 'candidate_shortlisted',
      relatedId: interviewId,
      isRead: false,
      createdAt: Date.now(),
    });

    return interviewId;
  },
});

export const confirmInterview = mutation({
  args: {
    interviewId: v.id('interviews'),
    hrId: v.id('users'),
  },
  handler: async (ctx, args) => {
    await ctx.db.patch(args.interviewId, {
      status: 'confirmed',
      confirmedAt: Date.now(),
    });

    const interview = await ctx.db.get(args.interviewId);
    if (interview) {
      // Notify admin about confirmation
      await ctx.db.insert('notifications', {
        userId: interview.adminId,
        title: 'Interview Confirmed',
        message: `Interview confirmed by HR for ${new Date(interview.interviewDate).toLocaleDateString()}`,
        type: 'candidate_confirmed',
        relatedId: args.interviewId,
        isRead: false,
        createdAt: Date.now(),
      });
    }

    return args.interviewId;
  },
});

export const getInterviewsForHR = query({
  args: { hrId: v.id('users') },
  handler: async (ctx, args) => {
    const interviews = await ctx.db
      .query('interviews')
      .filter((q) => q.eq(q.field('hrId'), args.hrId))
      .order('desc')
      .collect();

    const interviewsWithDetails = await Promise.all(
      interviews.map(async (interview) => {
        const candidate = await ctx.db.get(interview.candidateId);
        const job = await ctx.db.get(interview.jobId);
        return {
          ...interview,
          candidateName: candidate?.name || 'Unknown',
          candidateEmail: candidate?.email || 'Unknown',
          jobTitle: job?.title || 'Unknown',
        };
      })
    );

    return interviewsWithDetails;
  },
});

export const getAllInterviews = query({
  handler: async (ctx) => {
    const interviews = await ctx.db.query('interviews').order('desc').collect();

    const interviewsWithDetails = await Promise.all(
      interviews.map(async (interview) => {
        const candidate = await ctx.db.get(interview.candidateId);
        const job = await ctx.db.get(interview.jobId);
        const hr = await ctx.db.get(interview.hrId);
        return {
          ...interview,
          candidateName: candidate?.name || 'Unknown',
          candidateEmail: candidate?.email || 'Unknown',
          jobTitle: job?.title || 'Unknown',
          hrName: hr ? `${hr.firstName} ${hr.lastName}` : 'Unknown',
        };
      })
    );

    return interviewsWithDetails;
  },
});
