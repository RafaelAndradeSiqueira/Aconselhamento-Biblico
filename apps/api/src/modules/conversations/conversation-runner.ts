import { Inject, Injectable, Logger, type OnModuleInit } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { In, type Repository } from 'typeorm';
import { ModelCatalogService } from '../../ai/llm/model-catalog.service.js';
import { parseEnv } from '../../config/env.js';
import { DATA_CIPHER, type DataCipher } from '../../common/security/data-cipher.js';
import { CounselingService } from '../counseling/counseling.service.js';
import type { CounselingResult } from '../counseling/graph/counseling.state.js';
import { UsageService } from '../usage/usage.service.js';
import { User } from '../users/entities/user.entity.js';
import { buildHistory, titleFromThemes, type StoredTurn } from './conversation-history.js';
import { Conversation } from './entities/conversation.entity.js';
import { Message } from './entities/message.entity.js';

export interface RunJob {
  assistantMessageId: string;
  usageEventId: string;
}

@Injectable()
export class ConversationRunner implements OnModuleInit {
  private readonly logger = new Logger(ConversationRunner.name);
  private readonly concurrency = parseEnv().COUNSELING_CONCURRENCY;
  private readonly queue: RunJob[] = [];
  private running = 0;

  constructor(
    private readonly counseling: CounselingService,
    private readonly usage: UsageService,
    @Inject(DATA_CIPHER) private readonly cipher: DataCipher,
    @InjectRepository(Message) private readonly messages: Repository<Message>,
    @InjectRepository(Conversation) private readonly conversations: Repository<Conversation>,
    @InjectRepository(User) private readonly users: Repository<User>,
    private readonly catalog: ModelCatalogService,
  ) {}

  async onModuleInit() {
    const result = await this.messages.update({ status: 'processing' }, { status: 'error', stage: null, completedAt: new Date() });

    if (result.affected) this.logger.warn(`${result.affected} resposta(s) interrompida(s) marcadas como erro`);
  }

  enqueue(job: RunJob) {
    this.queue.push(job);
    this.pump();
  }

  async idle(): Promise<void> {
    while (this.running || this.queue.length) await new Promise((resolve) => setTimeout(resolve, 20));
  }

  private pump() {
    while (this.running < this.concurrency && this.queue.length) {
      const job = this.queue.shift()!;

      this.running += 1;
      void this.process(job).finally(() => {
        this.running -= 1;
        this.pump();
      });
    }
  }

  private async process(job: RunJob) {
    const assistant = await this.messages.findOneBy({ id: job.assistantMessageId });

    if (!assistant) {
      await this.usage.finish(job.usageEventId, null);

      return;
    }

    try {
      const previous = await this.messages.find({ where: { conversationId: assistant.conversationId }, order: { position: 'ASC' } });
      const turns: StoredTurn[] = previous
        .filter((message) => message.position < assistant.position - 1 && (message.role === 'user' || message.status === 'done'))
        .map((message) => ({
          role: message.role,
          content: message.contentEnc ? this.cipher.decrypt(message.contentEnc) : null,
          result: message.resultEnc ? this.cipher.decryptJson<CounselingResult>(message.resultEnc) : null,
        }));
      const question = previous.find((message) => message.position === assistant.position - 1);

      if (!question?.contentEnc) throw new Error('Mensagem da pessoa não encontrada');
      const model = await this.modelFor(assistant.conversationId);

      const run = await this.counseling.run({ message: this.cipher.decrypt(question.contentEnc), history: buildHistory(turns), model }, (stage) =>
        this.messages.update(assistant.id, { stage }),
      );

      await this.messages.update(assistant.id, {
        status: 'done',
        stage: null,
        kind: run.result.kind,
        resultEnc: this.cipher.encryptJson(run.result),
        completedAt: new Date(),
      });

      const conversation = await this.conversations.findOneBy({ id: assistant.conversationId });
      const title = run.result.kind === 'counsel' ? titleFromThemes(run.themes) : null;

      if (conversation && title && !conversation.titleEnc) await this.conversations.update(conversation.id, { titleEnc: this.cipher.encrypt(title) });
      else await this.conversations.update(assistant.conversationId, { updatedAt: new Date() });

      await this.usage.finish(job.usageEventId, {
        kind: run.result.kind,
        model: run.model,
        inputTokens: run.usage.inputTokens,
        outputTokens: run.usage.outputTokens,
        attempts: run.attempts,
        durationMs: run.durationMs,
      });
    } catch (error) {
      this.logger.error(`Falha ao preparar resposta ${assistant.id}: ${(error as Error).message}`);
      await this.messages.update(assistant.id, { status: 'error', stage: null, completedAt: new Date() });
      await this.usage.finish(job.usageEventId, null);
    }
  }

  private async modelFor(conversationId: string) {
    const conversation = await this.conversations.findOne({ where: { id: conversationId }, select: { id: true, userId: true } });
    const user = conversation ? await this.users.findOne({ where: { id: conversation.userId }, select: { id: true, llmModel: true } }) : null;

    return user?.llmModel && this.catalog.isAllowed(user.llmModel) ? user.llmModel : undefined;
  }

  async processingIn(conversationIds: string[]) {
    if (!conversationIds.length) return [];

    return this.messages.find({ where: { conversationId: In(conversationIds), status: 'processing' }, select: { id: true, conversationId: true } });
  }
}
