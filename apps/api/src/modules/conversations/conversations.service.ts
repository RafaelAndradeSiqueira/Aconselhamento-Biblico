import { ConflictException, Inject, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, type EntityManager, type Repository } from 'typeorm';
import { DATA_CIPHER, type DataCipher } from '../../common/security/data-cipher.js';
import { CounselingService } from '../counseling/counseling.service.js';
import type { CounselingResult } from '../counseling/graph/counseling.state.js';
import { UsageService } from '../usage/usage.service.js';
import { buildHistory } from './conversation-history.js';
import { ConversationRunner } from './conversation-runner.js';
import { MAX_USER_MESSAGES, type ConversationDetailDto, type ConversationListDto, type MessageDto } from './dto/conversation.dto.js';
import { Conversation } from './entities/conversation.entity.js';
import { Message } from './entities/message.entity.js';

const formatDate = (date: Date) => date.toLocaleDateString('pt-BR', { day: '2-digit', month: 'short', timeZone: 'America/Sao_Paulo' });

@Injectable()
export class ConversationsService {
  constructor(
    private readonly dataSource: DataSource,
    @InjectRepository(Conversation) private readonly conversations: Repository<Conversation>,
    @InjectRepository(Message) private readonly messages: Repository<Message>,
    @Inject(DATA_CIPHER) private readonly cipher: DataCipher,
    private readonly usage: UsageService,
    private readonly runner: ConversationRunner,
    private readonly counseling: CounselingService,
  ) {}

  private title(conversation: Conversation) {
    return conversation.titleEnc ? this.cipher.decrypt(conversation.titleEnc) : `Conversa de ${formatDate(conversation.createdAt)}`;
  }

  private async own(userId: string, id: string): Promise<Conversation> {
    const conversation = await this.conversations.findOneBy({ id, userId });

    if (!conversation) throw new NotFoundException('Conversa nÃ£o encontrada.');

    return conversation;
  }

  private async assertNothingProcessing(userId: string) {
    const [row] = (await this.dataSource.query(
      `SELECT count(*)::int AS total FROM messages m JOIN conversations c ON c.id = m.conversation_id WHERE c.user_id = $1 AND m.status = 'processing'`,
      [userId],
    )) as Array<{ total: number }>;

    if (row!.total) throw new ConflictException('Ainda estou preparando uma resposta para vocÃª. Aguarde ela ficar pronta.');
  }

  async list(userId: string): Promise<ConversationListDto> {
    const conversations = await this.conversations.find({ where: { userId }, relations: { messages: true }, order: { updatedAt: 'DESC' } });
    const [usedToday, month] = await Promise.all([this.usage.conversationsToday(userId), this.usage.monthUsage()]);

    return {
      conversations: conversations.map((conversation) => {
        const last = [...conversation.messages].sort((a, b) => b.position - a.position)[0];

        return {
          id: conversation.id,
          title: this.title(conversation),
          createdAt: conversation.createdAt.toISOString(),
          updatedAt: conversation.updatedAt.toISOString(),
          status: last?.status ?? 'done',
          messageCount: conversation.messages.filter((message) => message.role === 'user').length,
        };
      }),
      limits: { dailyLimit: this.usage.dailyLimit, usedToday, maxMessagesPerConversation: MAX_USER_MESSAGES, paused: month.paused },
    };
  }

  async get(userId: string, id: string): Promise<ConversationDetailDto> {
    const conversation = await this.own(userId, id);
    const messages = await this.messages.find({ where: { conversationId: id }, order: { position: 'ASC' } });
    const views: MessageDto[] = messages.map((message) => ({
      id: message.id,
      position: message.position,
      role: message.role,
      status: message.status,
      stage: message.stage,
      content: message.contentEnc ? this.cipher.decrypt(message.contentEnc) : null,
      result: message.resultEnc ? this.cipher.decryptJson<CounselingResult>(message.resultEnc) : null,
      createdAt: message.createdAt.toISOString(),
    }));
    const userCount = views.filter((message) => message.role === 'user').length;
    const last = views.at(-1);
    const messagesLeft = Math.max(0, MAX_USER_MESSAGES - userCount);
    const history = buildHistory(views.filter((message) => message.role === 'user' || message.status === 'done'));

    return {
      id: conversation.id,
      title: this.title(conversation),
      createdAt: conversation.createdAt.toISOString(),
      updatedAt: conversation.updatedAt.toISOString(),
      messages: views,
      messagesLeft,
      nextMode: history.length ? 'acompanhamento' : 'relato',
      canSend: messagesLeft > 0 && last?.status === 'done',
      attribution: this.counseling.bibleAttribution,
    };
  }

  private withUserLock<T>(userId: string, work: (manager: EntityManager) => Promise<T>): Promise<T> {
    return this.dataSource.transaction(async (manager) => {
      await manager.query('SELECT pg_advisory_xact_lock(hashtext($1))', [userId]);

      return work(manager);
    });
  }

  async start(userId: string, message: string): Promise<ConversationDetailDto> {
    const { conversationId, assistantId } = await this.withUserLock(userId, async (manager) => {
      await this.usage.assertCanStartConversation(userId);
      await this.assertNothingProcessing(userId);
      const conversation = await manager.save(Conversation, manager.create(Conversation, { userId }));

      await manager.insert(Message, { conversationId: conversation.id, position: 1, role: 'user', contentEnc: this.cipher.encrypt(message) });
      const assistant = await manager.save(
        Message,
        manager.create(Message, { conversationId: conversation.id, position: 2, role: 'assistant', status: 'processing', stage: 'triagem' }),
      );

      return { conversationId: conversation.id, assistantId: assistant.id };
    });

    this.runner.enqueue({ assistantMessageId: assistantId, usageEventId: await this.usage.start(userId, 'conversation', assistantId) });

    return this.get(userId, conversationId);
  }

  async followup(userId: string, id: string, message: string): Promise<ConversationDetailDto> {
    await this.own(userId, id);
    const messages = await this.messages.find({ where: { conversationId: id }, order: { position: 'ASC' } });
    const last = messages.at(-1);

    if (messages.some((item) => item.status === 'processing')) throw new ConflictException('Aguarde a resposta anterior ficar pronta.');
    if (last?.status === 'error') throw new ConflictException('A Ãºltima resposta falhou. Use "Tentar de novo" antes de enviar outra mensagem.');

    if (messages.filter((item) => item.role === 'user').length >= MAX_USER_MESSAGES) {
      throw new ConflictException(`Esta conversa jÃ¡ chegou ao limite de ${MAX_USER_MESSAGES} mensagens. VocÃª pode comeÃ§ar uma nova conversa.`);
    }

    const position = (last?.position ?? 0) + 1;
    const assistantId = await this.withUserLock(userId, async (manager) => {
      await this.usage.assertMonthlyCap();
      await this.assertNothingProcessing(userId);
      await manager.insert(Message, { conversationId: id, position, role: 'user', contentEnc: this.cipher.encrypt(message) });
      const assistant = await manager.save(
        Message,
        manager.create(Message, { conversationId: id, position: position + 1, role: 'assistant', status: 'processing', stage: 'triagem' }),
      );

      await manager.update(Conversation, id, { updatedAt: new Date() });

      return assistant.id;
    });

    this.runner.enqueue({ assistantMessageId: assistantId, usageEventId: await this.usage.start(userId, 'followup', assistantId) });

    return this.get(userId, id);
  }

  async retry(userId: string, id: string): Promise<ConversationDetailDto> {
    await this.own(userId, id);
    const last = await this.messages.findOne({ where: { conversationId: id }, order: { position: 'DESC' } });

    if (!last || last.role !== 'assistant' || last.status !== 'error') throw new ConflictException('NÃ£o hÃ¡ resposta com erro para tentar de novo.');
    await this.withUserLock(userId, async (manager) => {
      await this.usage.assertMonthlyCap();
      await this.assertNothingProcessing(userId);
      await manager.update(Message, last.id, { status: 'processing', stage: 'triagem', completedAt: null });
    });
    this.runner.enqueue({ assistantMessageId: last.id, usageEventId: await this.usage.start(userId, 'followup', last.id) });

    return this.get(userId, id);
  }

  async remove(userId: string, id: string): Promise<void> {
    const result = await this.conversations.delete({ id, userId });

    if (!result.affected) throw new NotFoundException('Conversa nÃ£o encontrada.');
  }
}
