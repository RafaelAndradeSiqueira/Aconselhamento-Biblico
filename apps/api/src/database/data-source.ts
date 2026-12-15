import 'reflect-metadata';
import { DataSource, type DataSourceOptions } from 'typeorm';
import { ALL_ENTITIES } from './entities.js';
import { InitBible1797206400000 } from './migrations/1797206400000-init-bible.js';
import { WidenEnrichmentSource1797292800000 } from './migrations/1797292800000-widen-enrichment-source.js';
import { AccountsAndConversations1797379200000 } from './migrations/1797379200000-accounts-and-conversations.js';
import { UserLlmModel1797465600000 } from './migrations/1797465600000-user-llm-model.js';

export const MIGRATIONS = [InitBible1797206400000, WidenEnrichmentSource1797292800000, AccountsAndConversations1797379200000, UserLlmModel1797465600000];

export function buildDataSourceOptions(databaseUrl: string): DataSourceOptions {
  return {
    type: 'postgres',
    url: databaseUrl,
    entities: ALL_ENTITIES,
    migrations: MIGRATIONS,
    synchronize: false,
  };
}

export function createDataSource(databaseUrl: string): DataSource {
  return new DataSource(buildDataSourceOptions(databaseUrl));
}
