import { describe, it, expect, vi, beforeEach } from 'vitest';
import { NotFoundException } from '@nestjs/common';
import { AiAssistantService } from './ai-assistant.service.js';

describe('AiAssistantService', () => {
  let service: AiAssistantService;

  const prisma = {
    aiConversation: {
      create: vi.fn(),
      findMany: vi.fn(),
      findFirst: vi.fn(),
      update: vi.fn(),
    },
    aiMessage: {
      create: vi.fn(),
      findMany: vi.fn(),
    },
  };

  const projectsService = {
    findOne: vi.fn(),
    findFiles: vi.fn(),
    findFile: vi.fn(),
  };

  const aiProvider = {
    generateConversationCompletion: vi.fn(),
  };

  beforeEach(() => {
    vi.clearAllMocks();

    service = new AiAssistantService(
      prisma as never,
      projectsService as never,
      aiProvider as never,
    );
  });

  it('creates a conversation for an owned project', async () => {
    projectsService.findOne.mockResolvedValue({
      id: 'project-1',
    });

    prisma.aiConversation.create.mockResolvedValue({
      id: 'conversation-1',
      title: 'New conversation',
    });

    const result = await service.createConversation('user-1', 'project-1', {});

    expect(result.id).toBe('conversation-1');
    expect(prisma.aiConversation.create).toHaveBeenCalled();
  });

  it('lists conversations for an owned project', async () => {
    projectsService.findOne.mockResolvedValue({ id: 'project-1' });
    prisma.aiConversation.findMany.mockResolvedValue([]);

    const result = await service.findConversations('user-1', 'project-1');

    expect(result).toEqual([]);
    expect(prisma.aiConversation.findMany).toHaveBeenCalled();
  });

  it('rejects access to another user conversation', async () => {
    projectsService.findOne.mockResolvedValue({ id: 'project-1' });
    prisma.aiConversation.findFirst.mockResolvedValue(null);

    await expect(
      service.findMessages('user-1', 'project-1', 'conversation-1'),
    ).rejects.toThrow(NotFoundException);
  });

  it('retrieves messages from an owned conversation', async () => {
    projectsService.findOne.mockResolvedValue({ id: 'project-1' });
    prisma.aiConversation.findFirst.mockResolvedValue({
      id: 'conversation-1',
    });
    prisma.aiMessage.findMany.mockResolvedValue([]);

    const result = await service.findMessages(
      'user-1',
      'project-1',
      'conversation-1',
    );

    expect(result).toEqual([]);
  });

  it('generates and saves an assistant response', async () => {
    projectsService.findOne.mockResolvedValue({
      id: 'project-1',
      name: 'Test Project',
      description: 'Test description',
    });

    projectsService.findFiles.mockResolvedValue([]);

    projectsService.findFile.mockResolvedValue({
      content: '',
    });

    prisma.aiConversation.findFirst.mockResolvedValue({
      id: 'conversation-1',
      title: 'New conversation',
    });

    prisma.aiMessage.create
      .mockResolvedValueOnce({ id: 'user-message' })
      .mockResolvedValueOnce({ id: 'assistant-message' });

    prisma.aiMessage.findMany.mockResolvedValue([
      { role: 'USER', content: 'Explain this project' },
    ]);

    aiProvider.generateConversationCompletion.mockResolvedValue(
      'This is a test response.',
    );

    prisma.aiConversation.update.mockResolvedValue({});

    const result = await service.sendMessage(
      'user-1',
      'project-1',
      'conversation-1',
      { content: 'Explain this project' },
    );

    expect(result.assistantMessage.id).toBe('assistant-message');
    expect(aiProvider.generateConversationCompletion).toHaveBeenCalledOnce();

    expect(prisma.aiConversation.update).toHaveBeenCalled();
  });

  it('preserves the user message when AI generation fails', async () => {
    projectsService.findOne.mockResolvedValue({
      id: 'project-1',
      name: 'Test Project',
      description: null,
    });

    projectsService.findFiles.mockResolvedValue([]);

    prisma.aiConversation.findFirst.mockResolvedValue({
      id: 'conversation-1',
      title: 'New conversation',
    });

    prisma.aiMessage.create.mockResolvedValueOnce({
      id: 'user-message',
    });

    prisma.aiMessage.findMany.mockResolvedValue([
      { role: 'USER', content: 'Help me' },
    ]);

    aiProvider.generateConversationCompletion.mockRejectedValue(
      new Error('AI provider unavailable'),
    );

    await expect(
      service.sendMessage('user-1', 'project-1', 'conversation-1', {
        content: 'Help me',
      }),
    ).rejects.toThrow('AI provider unavailable');

    expect(prisma.aiMessage.create).toHaveBeenCalledOnce();
  });
});
