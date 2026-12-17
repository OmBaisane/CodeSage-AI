import { z } from 'zod';

export const createConversationSchema = z.object({
  title: z.string().trim().min(1).max(120).optional(),
});

export const sendMessageSchema = z.object({
  content: z.string().trim().min(1).max(12000),
});

export type CreateConversationDto = z.infer<typeof createConversationSchema>;

export type SendMessageDto = z.infer<typeof sendMessageSchema>;
