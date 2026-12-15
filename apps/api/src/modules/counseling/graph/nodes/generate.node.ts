import { promptMessages } from '../../../../ai/llm/llm.types.js';
import * as counsel from '../../../../ai/prompts/counsel.prompt.js';
import * as followup from '../../../../ai/prompts/followup.prompt.js';
import { addUsage, usageOfError, type CounselingDeps, type CounselingState, type CounselingUpdate, type Draft } from '../counseling.state.js';

export const generateNode =
  (deps: CounselingDeps) =>
  async (state: CounselingState): Promise<CounselingUpdate> => {
    const understanding = state.understanding!;
    const attempts = state.attempts + 1;
    const callContext = { node: 'gerar', meta: { attempt: attempts } };

    try {
      let draft: Draft;
      let usage;

      if (state.history.length) {
        const prompt = followup.getUserPromptTemplate({
          history: state.history,
          message: state.message,
          passages: state.passages,
          validationErrors: state.validationErrors,
        });
        const response = await deps.llm.structured(
          [
            { role: 'system', content: followup.getSystemPrompt() },
            { role: 'user', content: prompt },
          ],
          followup.followupSchema,
          'acompanhamento',
          callContext,
        );

        draft = { mode: 'followup', value: response.value };
        usage = response.usage;
      } else {
        const prompt = counsel.getUserPromptTemplate({
          message: state.message,
          summary: understanding.summary,
          needs: understanding.needs,
          passages: state.passages,
          validationErrors: state.validationErrors,
        });
        const response = await deps.llm.structured(promptMessages(counsel.getSystemPrompt(), prompt), counsel.counselSchema, 'aconselhamento', callContext);

        draft = { mode: 'counsel', value: response.value };
        usage = response.usage;
      }

      return { draft, attempts, usage: addUsage(state.usage, usage) };
    } catch (error) {
      return {
        draft: null,
        attempts,
        validationErrors: ['a resposta anterior não seguiu o formato exigido: devolva exatamente o schema pedido'],
        usage: addUsage(state.usage, usageOfError(error)),
        notes: [...state.notes, `gerar (tentativa ${attempts}): ${(error as Error).message}`],
      };
    }
  };
