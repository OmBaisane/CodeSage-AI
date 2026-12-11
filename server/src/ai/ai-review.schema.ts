import { z } from 'zod';

export const aiFindingSchema = z.object({
  category: z.enum([
    'CORRECTNESS',
    'SECURITY',
    'RELIABILITY',
    'MAINTAINABILITY',
    'PERFORMANCE',
  ]),

  severity: z.enum(['CRITICAL', 'HIGH', 'MEDIUM', 'LOW', 'INFO']),

  title: z.string().min(1).max(200),
  description: z.string().min(1),
  filePath: z.string().min(1).max(500),

  startLine: z.number().int().positive().nullable(),
  endLine: z.number().int().positive().nullable(),

  evidence: z.string().nullable(),
  suggestion: z.string().nullable(),
});

export const aiReviewResponseSchema = z.object({
  summary: z.string().min(1),
  findings: z.array(aiFindingSchema),
});

export type AiReviewResponse = z.infer<typeof aiReviewResponseSchema>;
