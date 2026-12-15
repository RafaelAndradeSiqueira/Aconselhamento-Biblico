import { Session } from '../modules/auth/entities/session.entity.js';
import { UserToken } from '../modules/auth/entities/user-token.entity.js';
import { BIBLE_ENTITIES } from '../modules/bible/entities/index.js';
import { Conversation } from '../modules/conversations/entities/conversation.entity.js';
import { Message } from '../modules/conversations/entities/message.entity.js';
import { UsageEvent } from '../modules/usage/entities/usage-event.entity.js';
import { User } from '../modules/users/entities/user.entity.js';

export const ALL_ENTITIES = [...BIBLE_ENTITIES, User, Session, UserToken, Conversation, Message, UsageEvent];
