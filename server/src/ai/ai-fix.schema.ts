import { z } from 'zod';

export const aiFixResponseSchema = z.object({
  explanation: z.string().min(1).max(12000),
  impact: z.string().min(1).max(12000),
  instructions: z.string().min(1).max(12000),
  changeSummary: z.string().min(1).max(12000),
  correctedContent: z.string().min(1),
});

export type AiFixResponse = z.infer<typeof aiFixResponseSchema>;
