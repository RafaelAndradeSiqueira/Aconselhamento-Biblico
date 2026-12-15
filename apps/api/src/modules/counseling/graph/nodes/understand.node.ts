import { promptMessages } from '../../../../ai/llm/llm.types.js';
import { getSystemPrompt, getUserPromptTemplate, understandingSchema } from '../../../../ai/prompts/understanding.prompt.js';
import { FALLBACK_TEXT } from '../../safety/templates.js';
import { addUsage, usageOfError, type CounselingDeps, type CounselingState, type CounselingUpdate } from '../counseling.state.js';

export const understandNode =
  (deps: CounselingDeps) =>
  async (state: CounselingState): Promise<CounselingUpdate> => {
    try {
      const { value, usage } = await deps.llm.structured(
        promptMessages(getSystemPrompt(), getUserPromptTemplate(state.message, state.history)),
        understandingSchema,
        'entender',
        {
          node: 'entender',
        },
      );

      return { understanding: value, usage: addUsage(state.usage, usage) };
    } catch (error) {
      return {
        usage: addUsage(state.usage, usageOfError(error)),
        notes: [...state.notes, `entender: ${(error as Error).message}`],
        result: { kind: 'fallback', text: FALLBACK_TEXT },
      };
    }
  };
