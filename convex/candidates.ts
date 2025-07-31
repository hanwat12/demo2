import { mutation, query } from './_generated/server';
import { v } from 'convex/values';

export const uploadCandidate = mutation({
  args: {
    jobId: v.id('jobs'),
    name: v.string(),
    email: v.string(),
    experience: v.number(),
    resumeUrl: v.string(),
    fileName: v.string(),
    uploadedBy: v.id('users'),
  },
  handler: async (ctx, args) => {
    const candidateId = await ctx.db.insert('candidates', {
      ...args,
      status: 'uploaded',
      uploadedAt: Date.now(),
    });

    // Notify admin about new candidate upload
    const adminUser = await ctx.db
      .query('users')
      .filter((q) => q.eq(q.field('role'), 'admin'))
      .first();

    if (adminUser) {
      await ctx.db.insert('notifications', {
        userId: adminUser._id,
        title: 'New Candidate Uploaded',
        message: `${args.name} has been uploaded for review.`,
        type: 'candidate_uploaded',
        relatedId: candidateId,
        isRead: false,
        createdAt: Date.now(),
      });
    }

    return candidateId;
  },
});

export const getCandidatesByJob = query({
  args: { jobId: v.id('jobs') },
  handler: async (ctx, args) => {
    const candidates = await ctx.db
      .query('candidates')
      .filter((q) => q.eq(q.field('jobId'), args.jobId))
      .order('desc')
      .collect();

    const candidatesWithDetails = await Promise.all(
      candidates.map(async (candidate) => {
        const uploader = await ctx.db.get(candidate.uploadedBy);
        const job = await ctx.db.get(candidate.jobId);
        return {
          ...candidate,
          uploaderName: uploader ? `${uploader.firstName} ${uploader.lastName}` : 'Unknown',
          jobTitle: job?.title || 'Unknown',
        };
      })
    );

    return candidatesWithDetails;
  },
});

export const getAllCandidates = query({
  handler: async (ctx) => {
    const candidates = await ctx.db.query('candidates').order('desc').collect();

    const candidatesWithDetails = await Promise.all(
      candidates.map(async (candidate) => {
        const uploader = await ctx.db.get(candidate.uploadedBy);
        const job = await ctx.db.get(candidate.jobId);
        return {
          ...candidate,
          uploaderName: uploader ? `${uploader.firstName} ${uploader.lastName}` : 'Unknown',
          jobTitle: job?.title || 'Unknown',
          resumeUrl: candidate.resumeUrl,
          fileName: candidate.fileName,
        };
      })
    );

    return candidatesWithDetails;
  },
});

export const shortlistCandidate = mutation({
  args: {
    candidateId: v.id('candidates'),
    adminId: v.id('users'),
  },
  handler: async (ctx, args) => {
    await ctx.db.patch(args.candidateId, {
      status: 'shortlisted',
      shortlistedAt: Date.now(),
    });

    const candidate = await ctx.db.get(args.candidateId);
    if (candidate) {
      // Notify HR who uploaded this candidate
      await ctx.db.insert('notifications', {
        userId: candidate.uploadedBy,
        title: 'Candidate Shortlisted',
        message: `${candidate.name} has been shortlisted for review.`,
        type: 'candidate_shortlisted',
        relatedId: args.candidateId,
        isRead: false,
        createdAt: Date.now(),
      });
    }

    return args.candidateId;
  },
});

export const confirmCandidate = mutation({
  args: {
    candidateId: v.id('candidates'),
    hrId: v.id('users'),
  },
  handler: async (ctx, args) => {
    await ctx.db.patch(args.candidateId, {
      status: 'confirmed',
      confirmedAt: Date.now(),
    });

    const candidate = await ctx.db.get(args.candidateId);
    if (candidate) {
      // Notify admin about confirmation
      const adminUser = await ctx.db
        .query('users')
        .filter((q) => q.eq(q.field('role'), 'admin'))
        .first();

      if (adminUser) {
        await ctx.db.insert('notifications', {
          userId: adminUser._id,
          title: 'Candidate Confirmed',
          message: `${candidate.name} has been confirmed by HR.`,
          type: 'candidate_confirmed',
          relatedId: args.candidateId,
          isRead: false,
          createdAt: Date.now(),
        });
      }
    }

    return args.candidateId;
  },
});

export const getShortlistedCandidates = query({
  handler: async (ctx) => {
    const candidates = await ctx.db
      .query('candidates')
      .filter((q) => q.eq(q.field('status'), 'shortlisted'))
      .order('desc')
      .collect();

    const candidatesWithDetails = await Promise.all(
      candidates.map(async (candidate) => {
        const uploader = await ctx.db.get(candidate.uploadedBy);
        const job = await ctx.db.get(candidate.jobId);
        return {
          ...candidate,
          uploaderName: uploader ? `${uploader.firstName} ${uploader.lastName}` : 'Unknown',
          jobTitle: job?.title || 'Unknown',
        };
      })
    );

    return candidatesWithDetails;
  },
});

export const getCandidateById = query({
  args: { candidateId: v.id('candidates') },
  handler: async (ctx, args) => {
    const candidate = await ctx.db.get(args.candidateId);
    if (!candidate) {
      return null;
    }
    const uploader = await ctx.db.get(candidate.uploadedBy);
    const job = await ctx.db.get(candidate.jobId);
    return {
      ...candidate,
      uploaderName: uploader ? `${uploader.firstName} ${uploader.lastName}` : 'Unknown',
      jobTitle: job?.title || 'Unknown',
    };
  },
});

// New mutation to update candidate status to selected, rejected, or on-hold
export const updateCandidateStatus = mutation({
  args: {
    candidateId: v.id('candidates'),
    status: v.union(v.literal('selected'), v.literal('rejected'), v.literal('on-hold')),
    updatedBy: v.id('users'),
  },
  handler: async (ctx, args) => {
    // Check current status to prevent changes after selection
    const currentCandidate = await ctx.db.get(args.candidateId);
    if (currentCandidate?.status === 'selected') {
      throw new Error('Cannot change status of already selected candidate');
    }

    await ctx.db.patch(args.candidateId, {
      status: args.status,
    });

    const candidate = await ctx.db.get(args.candidateId);
    if (candidate) {
      // Notify uploader or admin about status update
      const notifyUserId = candidate.uploadedBy;
      let title = '';
      let message = '';

      switch (args.status) {
        case 'selected':
          title = 'Candidate Selected';
          message = `${candidate.name} has been selected for the job.`;
          break;
        case 'rejected':
          title = 'Candidate Rejected';
          message = `${candidate.name} has been rejected for the job.`;
          break;
        case 'on-hold':
          title = 'Candidate On-Hold';
          message = `${candidate.name} is put on hold for the job.`;
          break;
      }

      await ctx.db.insert('notifications', {
        userId: notifyUserId,
        title,
        message,
        type:
          args.status === 'selected'
            ? 'candidate_confirmed'
            : args.status === 'rejected'
              ? 'candidate_shortlisted'
              : 'candidate_confirmed',
        relatedId: args.candidateId,
        isRead: false,
        createdAt: Date.now(),
      });
    }

    return args.candidateId;
  },
});

// New query to get all rejected candidates
export const getRejectedCandidates = query({
  handler: async (ctx) => {
    const candidates = await ctx.db
      .query('candidates')
      .filter((q) => q.eq(q.field('status'), 'rejected'))
      .order('desc')
      .collect();

    const candidatesWithDetails = await Promise.all(
      candidates.map(async (candidate) => {
        const uploader = await ctx.db.get(candidate.uploadedBy);
        const job = await ctx.db.get(candidate.jobId);
        return {
          ...candidate,
          uploaderName: uploader ? `${uploader.firstName} ${uploader.lastName}` : 'Unknown',
          jobTitle: job?.title || 'Unknown',
        };
      })
    );

    return candidatesWithDetails;
  },
});

export const getSelectedCandidates = query({
  handler: async (ctx) => {
    const candidates = await ctx.db
      .query('candidates')
      .filter((q) => q.eq(q.field('status'), 'selected'))
      .order('desc')
      .collect();

    const candidatesWithDetails = await Promise.all(
      candidates.map(async (candidate) => {
        const uploader = await ctx.db.get(candidate.uploadedBy);
        const job = await ctx.db.get(candidate.jobId);
        return {
          ...candidate,
          uploaderName: uploader ? `${uploader.firstName} ${uploader.lastName}` : 'Unknown',
          jobTitle: job?.title || 'Unknown',
        };
      })
    );

    return candidatesWithDetails;
  },
});

export const getOnHoldCandidates = query({
  handler: async (ctx) => {
    const candidates = await ctx.db
      .query('candidates')
      .filter((q) => q.eq(q.field('status'), 'on-hold'))
      .order('desc')
      .collect();

    const candidatesWithDetails = await Promise.all(
      candidates.map(async (candidate) => {
        const uploader = await ctx.db.get(candidate.uploadedBy);
        const job = await ctx.db.get(candidate.jobId);
        return {
          ...candidate,
          uploaderName: uploader ? `${uploader.firstName} ${uploader.lastName}` : 'Unknown',
          jobTitle: job?.title || 'Unknown',
        };
      })
    );

    return candidatesWithDetails;
  },
});

// New mutation to update candidate details
export const updateCandidateDetails = mutation({
  args: {
    candidateId: v.id('candidates'),
    details: v.object({
      name: v.string(),
      email: v.string(),
      mobile: v.string(),
      address: v.string(),
      ctc: v.string(),
      finalSalary: v.string(),
      position: v.string(),
      joiningDate: v.string(),
      department: v.string(),
    }),
    updatedBy: v.id('users'),
  },
  handler: async (ctx, args) => {
    await ctx.db.patch(args.candidateId, {
      ...args.details,
    });

    // Optionally, you can add notification or logging here

    return args.candidateId;
  },
});

// New mutation to save offer letter data
export const saveOfferLetter = mutation({
  args: {
    candidateId: v.id('candidates'),
    candidateDetails: v.object({
      name: v.string(),
      email: v.string(),
      mobile: v.string(),
      address: v.string(),
      ctc: v.string(),
      finalSalary: v.string(),
      position: v.string(),
      joiningDate: v.string(),
      department: v.string(),
    }),
    generatedBy: v.id('users'),
    offerLetterUrl: v.string(),
  },
  handler: async (ctx, args) => {
    // Save offer letter URL and candidate details to the candidate record
    await ctx.db.patch(args.candidateId, {
      // Flatten candidateDetails fields into the candidate record
      name: args.candidateDetails.name,
      email: args.candidateDetails.email,
      mobile: args.candidateDetails.mobile,
      address: args.candidateDetails.address,
      ctc: args.candidateDetails.ctc,
      finalSalary: args.candidateDetails.finalSalary,
      position: args.candidateDetails.position,
      joiningDate: args.candidateDetails.joiningDate,
      department: args.candidateDetails.department,
      offerLetterUrl: args.offerLetterUrl,
      offerLetterGeneratedBy: args.generatedBy,
      offerLetterGeneratedAt: Date.now(),
    });

    // Optionally, add notification or logging here

    return args.candidateId;
  },
});
