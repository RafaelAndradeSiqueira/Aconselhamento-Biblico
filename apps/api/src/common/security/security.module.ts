import { Global, Module } from '@nestjs/common';
import { parseEnv } from '../../config/env.js';
import { DATA_CIPHER, DataCipher } from './data-cipher.js';

@Global()
@Module({
  providers: [{ provide: DATA_CIPHER, useFactory: () => new DataCipher(parseEnv().DATA_ENCRYPTION_KEY) }],
  exports: [DATA_CIPHER],
})
export class SecurityModule {}
