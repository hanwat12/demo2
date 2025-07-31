// import { defineSchema, defineTable } from 'convex/server';
// import { v } from 'convex/values';

// export default defineSchema({
//   users: defineTable({
//     email: v.string(),
//     password: v.string(),
//     firstName: v.string(),
//     lastName: v.string(),
//     role: v.union(v.literal('admin'), v.literal('hr')),
//     phone: v.optional(v.string()),
//     createdAt: v.number(),
//   }).index('by_email', ['email']),

//   jobs: defineTable({
//     title: v.string(),
//     description: v.string(),
//     location: v.string(),
//     role: v.string(),
//     department: v.string(),
//     experienceRequired: v.number(),
//     salaryMin: v.number(),
//     salaryMax: v.number(),
//     currency: v.optional(v.string()),
//     requiredSkills: v.optional(v.array(v.string())),
//     status: v.optional(v.string()),
//     postedBy: v.id('users'),
//     applicationDeadline: v.optional(v.number()),
//     closingDate: v.optional(v.number()),
//     createdAt: v.number(),
//   }),

//   candidates: defineTable({
//     jobId: v.id('jobs'),
//     name: v.string(),
//     email: v.string(),
//     experience: v.number(),
//     resumeUrl: v.string(),
//     fileName: v.string(),
//     uploadedBy: v.id('users'),
//     status: v.union(
//       v.literal('uploaded'),
//       v.literal('shortlisted'),
//       v.literal('confirmed'),
//       v.literal('interviewed'),
//       v.literal('selected'),
//       v.literal('rejected'),
//       v.literal('on-hold'),
//       v.literal('offer-sent')
//     ),
//     uploadedAt: v.number(),
//     shortlistedAt: v.optional(v.number()),
//     confirmedAt: v.optional(v.number()),
//     mobile: v.optional(v.string()),
//     address: v.optional(v.string()),
//     ctc: v.optional(v.string()),
//     finalSalary: v.optional(v.string()),
//   }),

//   queries: defineTable({
//     senderId: v.id('users'),
//     subject: v.string(),
//     message: v.string(),
//     senderRole: v.union(v.literal('admin'), v.literal('hr')),
//     status: v.union(v.literal('open'), v.literal('closed')),
//     createdAt: v.number(),
//     updatedAt: v.number(),
//   }),

//   queryReplies: defineTable({
//     queryId: v.id('queries'),
//     senderId: v.id('users'),
//     message: v.string(),
//     senderRole: v.union(v.literal('admin'), v.literal('hr')),
//     createdAt: v.number(),
//   }),

//   query_responses: defineTable({
//     queryId: v.id('queries'),
//     responderId: v.id('users'),
//     message: v.string(),
//     createdAt: v.number(),
//   }),

//   notifications: defineTable({
//     userId: v.id('users'),
//     title: v.string(),
//     message: v.string(),
//     type: v.union(
//       v.literal('candidate_uploaded'),
//       v.literal('candidate_shortlisted'),
//       v.literal('candidate_confirmed'),
//       v.literal('query_sent'),
//       v.literal('query_responded'),
//       v.literal('query_received'),
//       v.literal('query_reply')
//     ),
//     relatedId: v.optional(v.string()),
//     isRead: v.boolean(),
//     createdAt: v.number(),
//   }).index('by_user', ['userId']),

//   interviews: defineTable({
//     candidateId: v.id('candidates'),
//     jobId: v.id('jobs'),
//     hrId: v.id('users'),
//     adminId: v.id('users'),
//     interviewDate: v.number(),
//     interviewTime: v.string(),
//     location: v.optional(v.string()),
//     notes: v.optional(v.string()),
//     scheduledBy: v.id('users'),
//     status: v.string(),
//     createdAt: v.number(),
//     confirmedAt: v.optional(v.number()),
//   }),

//   feedback: defineTable({
//     name: v.string(),
//     role: v.string(),
//     message: v.string(),
//     submittedBy: v.id('users'),
//     createdAt: v.number(),
//   }),

//   offerLetters: defineTable({
//     candidateId: v.id('candidates'),
//     content: v.string(),
//     candidateDetails: v.object({
//       name: v.string(),
//       email: v.string(),
//       mobile: v.string(),
//       address: v.string(),
//       ctc: v.string(),
//       finalSalary: v.string(),
//     }),
//     generatedBy: v.id('users'),
//     generatedAt: v.number(),
//     status: v.union(v.literal('sent'), v.literal('accepted'), v.literal('rejected')),
//   }),
// });

import { defineSchema, defineTable } from 'convex/server';
import { v } from 'convex/values';

export default defineSchema({
  users: defineTable({
    email: v.string(),
    password: v.string(),
    firstName: v.string(),
    lastName: v.string(),
    role: v.union(v.literal('admin'), v.literal('hr')),
    phone: v.optional(v.string()),
    createdAt: v.number(),
  }).index('by_email', ['email']),

  jobs: defineTable({
    title: v.string(),
    description: v.string(),
    location: v.string(),
    role: v.string(),
    department: v.string(),
    experienceRequired: v.number(),
    salaryMin: v.number(),
    salaryMax: v.number(),
    currency: v.optional(v.string()),
    requiredSkills: v.optional(v.array(v.string())),
    status: v.optional(v.string()),
    postedBy: v.id('users'),
    applicationDeadline: v.optional(v.number()),
    closingDate: v.optional(v.number()),
    createdAt: v.number(),
  }),

  candidates: defineTable({
    jobId: v.id('jobs'),
    name: v.string(),
    email: v.string(),
    experience: v.number(),
    resumeUrl: v.string(),
    fileName: v.string(),
    uploadedBy: v.id('users'),
    status: v.union(
      v.literal('uploaded'),
      v.literal('shortlisted'),
      v.literal('confirmed'),
      v.literal('interviewed'),
      v.literal('selected'),
      v.literal('rejected'),
      v.literal('on-hold'),
      v.literal('offer-sent'),
      v.literal('offer-accepted'),
      v.literal('offer-rejected')
    ),
    uploadedAt: v.number(),
    shortlistedAt: v.optional(v.number()),
    confirmedAt: v.optional(v.number()),
    mobile: v.optional(v.string()),
    address: v.optional(v.string()),
    ctc: v.optional(v.string()),
    finalSalary: v.optional(v.string()),
    position: v.optional(v.string()),
    joiningDate: v.optional(v.string()),
    department: v.optional(v.string()),
    offerLetterGenerated: v.optional(v.boolean()),
    offerLetterGeneratedAt: v.optional(v.number()),
    offerLetterGeneratedBy: v.optional(v.id('users')),
    offerLetterUrl: v.optional(v.string()),
  }),

  queries: defineTable({
    senderId: v.id('users'),
    subject: v.string(),
    message: v.string(),
    senderRole: v.union(v.literal('admin'), v.literal('hr')),
    status: v.union(v.literal('open'), v.literal('closed')),
    createdAt: v.number(),
    updatedAt: v.number(),
  }),

  queryReplies: defineTable({
    queryId: v.id('queries'),
    senderId: v.id('users'),
    message: v.string(),
    senderRole: v.union(v.literal('admin'), v.literal('hr')),
    createdAt: v.number(),
  }),

  query_responses: defineTable({
    queryId: v.id('queries'),
    responderId: v.id('users'),
    message: v.string(),
    createdAt: v.number(),
  }),

  notifications: defineTable({
    userId: v.id('users'),
    title: v.string(),
    message: v.string(),
    type: v.union(
      v.literal('candidate_uploaded'),
      v.literal('candidate_shortlisted'),
      v.literal('candidate_confirmed'),
      v.literal('query_sent'),
      v.literal('query_responded'),
      v.literal('query_received'),
      v.literal('query_reply')
    ),
    relatedId: v.optional(v.string()),
    isRead: v.boolean(),
    createdAt: v.number(),
  }).index('by_user', ['userId']),

  interviews: defineTable({
    candidateId: v.id('candidates'),
    jobId: v.id('jobs'),
    hrId: v.id('users'),
    adminId: v.id('users'),
    interviewDate: v.number(),
    interviewTime: v.string(),
    location: v.optional(v.string()),
    notes: v.optional(v.string()),
    scheduledBy: v.id('users'),
    status: v.string(),
    createdAt: v.number(),
    confirmedAt: v.optional(v.number()),
  }),

  feedback: defineTable({
    name: v.string(),
    role: v.string(),
    message: v.string(),
    submittedBy: v.id('users'),
    createdAt: v.number(),
  }),

  // Updated offerLetters table with enhanced functionality
  offerLetters: defineTable({
    candidateId: v.id('candidates'),
    content: v.string(),
    candidateDetails: v.object({
      name: v.string(),
      email: v.string(),
      mobile: v.string(),
      address: v.string(),
      ctc: v.string(),
      finalSalary: v.string(),
      position: v.optional(v.string()),
      joiningDate: v.optional(v.string()),
      department: v.optional(v.string()),
    }),
    generatedBy: v.id('users'),
    generatedAt: v.number(),
    status: v.union(v.literal('sent'), v.literal('accepted'), v.literal('rejected')),
    offerLetterUrl: v.optional(v.string()), // For storing PDF URL
  }).index('by_candidate', ['candidateId']),
});
