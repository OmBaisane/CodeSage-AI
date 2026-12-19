import {
  GatewayTimeoutException,
  HttpException,
  Injectable,
  InternalServerErrorException,
  Logger,
  ServiceUnavailableException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

export interface AiChatMessage {
  role: 'user' | 'assistant';
  content: string;
}

interface GroqResponse {
  choices?: Array<{
    message?: {
      content?: string | null;
    };
  }>;
  error?: {
    message?: string;
  };
}

@Injectable()
export class AiProviderService {
  private readonly logger = new Logger(AiProviderService.name);

  constructor(private readonly configService: ConfigService) {}

  async generateCompletion(
    systemPrompt: string,
    userPrompt: string,
    maxCompletionTokens?: number,
  ): Promise<string> {
    return this.requestCompletion([
      { role: 'system', content: systemPrompt },
      { role: 'user', content: userPrompt },
    ], maxCompletionTokens);
  }

  async generateConversationCompletion(
    systemPrompt: string,
    conversationMessages: AiChatMessage[],
  ): Promise<string> {
    if (conversationMessages.length === 0) {
      throw new InternalServerErrorException(
        'Conversation messages cannot be empty.',
      );
    }

    return this.requestCompletion([
      { role: 'system', content: systemPrompt },
      ...conversationMessages,
    ]);
  }

  private async requestCompletion(
    messages: Array<{
      role: 'system' | 'user' | 'assistant';
      content: string;
    }>,
    maxCompletionTokens?: number,
  ): Promise<string> {
    const apiKey = this.configService.getOrThrow<string>('GROQ_API_KEY');
    const model = this.configService.getOrThrow<string>('GROQ_MODEL');
    const timeout = this.configService.get<number>(
      'AI_REQUEST_TIMEOUT_MS',
      60000,
    );
    const maxRetries = this.configService.get<number>('AI_MAX_RETRIES', 2);
    const maxTokens = this.configService.get<number>(
      'AI_MAX_OUTPUT_TOKENS',
      8192,
    );
    const effectiveMaxTokens = maxCompletionTokens ?? maxTokens;

    const url = 'https://api.groq.com/openai/v1/chat/completions';

    for (let attempt = 0; attempt <= maxRetries; attempt++) {
      try {
        const response = await fetch(url, {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${apiKey}`,
            'Content-Type': 'application/json',
          },
          signal: AbortSignal.timeout(timeout),
          body: JSON.stringify({
            model,
            messages,
            max_completion_tokens: effectiveMaxTokens,
            temperature: 0.2,
          }),
        });

        const data = (await response.json()) as GroqResponse;

        if (!response.ok) {
          const providerMessage =
            typeof data.error?.message === 'string'
              ? data.error.message.slice(0, 500)
              : 'No provider error message supplied.';

          this.logger.error(
            `Groq API request failed. Status: ${response.status}. Message: ${providerMessage}`,
          );

          if (response.status === 429) {
            const retryHeader = Number(response.headers.get('retry-after'));
            const retryMatch = providerMessage.match(/try again in ([\d.]+)s/i);
            const retrySeconds = Number.isFinite(retryHeader) && retryHeader > 0
              ? retryHeader
              : retryMatch
                ? Number(retryMatch[1])
                : 10;

            if (attempt < maxRetries) {
              const waitMs = Math.ceil(retrySeconds * 1000) + 500;
              this.logger.warn(`Groq rate limit reached. Retrying in ${waitMs}ms.`);
              await new Promise((resolve) => setTimeout(resolve, waitMs));
              continue;
            }

            throw new ServiceUnavailableException(
              'AI provider rate limit reached. Please try again later.',
            );
          }

          if (response.status >= 500) {
            throw new ServiceUnavailableException(
              'AI provider is temporarily unavailable.',
            );
          }

          throw new InternalServerErrorException(
            'AI provider rejected the review request.',
          );
        }

        const content = data.choices?.[0]?.message?.content;

        if (typeof content !== 'string' || !content.trim()) {
          throw new InternalServerErrorException(
            'AI provider returned an empty response.',
          );
        }

        return content;
      } catch (error) {
        if (error instanceof InternalServerErrorException) {
          throw error;
        }

        if (
          error instanceof HttpException &&
          !(error instanceof ServiceUnavailableException)
        ) {
          throw error;
        }

        if (attempt === maxRetries) {
          if (error instanceof Error && error.name === 'TimeoutError') {
            throw new GatewayTimeoutException('AI provider request timed out.');
          }

          if (error instanceof ServiceUnavailableException) {
            throw error;
          }

          this.logger.error(
            `Groq API request failed after retries: ${
              error instanceof Error ? error.message : String(error)
            }`,
            error instanceof Error ? error.stack : undefined,
          );

          throw new ServiceUnavailableException(
            'Unable to reach the AI provider.',
          );
        }

        const delay = Math.min(1000 * 2 ** attempt, 5000);
        await new Promise((resolve) => setTimeout(resolve, delay));
      }
    }

    throw new InternalServerErrorException(
      'AI provider request could not be completed.',
    );
  }
}

