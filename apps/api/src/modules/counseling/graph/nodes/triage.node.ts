import { promptMessages } from '../../../../ai/llm/llm.types.js';
import { getSystemPrompt, getUserPromptTemplate, triageSchema } from '../../../../ai/prompts/triage.prompt.js';
import { hasCrisisSignal } from '../../safety/crisis-signals.js';
import { addUsage, usageOfError, type CounselingDeps, type CounselingState, type CounselingUpdate } from '../counseling.state.js';

export const triageNode =
  (deps: CounselingDeps) =>
  async (state: CounselingState): Promise<CounselingUpdate> => {
    if (hasCrisisSignal(state.message)) {
      return { triage: { category: 'crise', reason: 'sinal de risco detectado por regra', source: 'regra' } };
    }

    try {
      const { value, usage } = await deps.llm.structured(promptMessages(getSystemPrompt(), getUserPromptTemplate(state.message)), triageSchema, 'triagem', {
        node: 'triagem',
      });

      return { triage: { ...value, source: 'llm' }, usage: addUsage(state.usage, usage) };
    } catch (error) {
      return {
        triage: { category: 'aconselhamento', reason: 'triagem por IA indisponível', source: 'padrao' },
        usage: addUsage(state.usage, usageOfError(error)),
        notes: [...state.notes, 'triagem: falha na IA, seguiu como aconselhamento'],
      };
    }
  };
