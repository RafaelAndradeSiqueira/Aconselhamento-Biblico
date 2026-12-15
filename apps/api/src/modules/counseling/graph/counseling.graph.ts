import { END, START, StateGraph } from '@langchain/langgraph';
import { CounselingStateSchema, type CounselingDeps, type CounselingState } from './counseling.state.js';
import { crisisNode, offTopicNode } from './nodes/fixed-responses.node.js';
import { generateNode } from './nodes/generate.node.js';
import { retrieveNode } from './nodes/retrieve.node.js';
import { triageNode } from './nodes/triage.node.js';
import { understandNode } from './nodes/understand.node.js';
import { validateNode } from './nodes/validate.node.js';

export function buildCounselingGraph(deps: CounselingDeps) {
  const afterTriage = (state: CounselingState) => {
    if (state.triage?.category === 'crise') return 'crise';
    if (state.triage?.category === 'fora_do_tema') return 'fora_do_tema';

    return 'entender';
  };

  const continueUnlessDone = (next: string) => (state: CounselingState) => (state.result ? END : next);

  return new StateGraph({ stateSchema: CounselingStateSchema })
    .addNode('triagem', triageNode(deps))
    .addNode('crise', crisisNode(deps))
    .addNode('fora_do_tema', offTopicNode())
    .addNode('entender', understandNode(deps))
    .addNode('recuperar', retrieveNode(deps))
    .addNode('gerar', generateNode(deps))
    .addNode('validar', validateNode(deps))
    .addEdge(START, 'triagem')
    .addConditionalEdges('triagem', afterTriage, ['crise', 'fora_do_tema', 'entender'])
    .addEdge('crise', END)
    .addEdge('fora_do_tema', END)
    .addConditionalEdges('entender', continueUnlessDone('recuperar'), ['recuperar', END])
    .addConditionalEdges('recuperar', continueUnlessDone('gerar'), ['gerar', END])
    .addEdge('gerar', 'validar')
    .addConditionalEdges('validar', continueUnlessDone('gerar'), ['gerar', END])
    .compile();
}

export type CounselingGraph = ReturnType<typeof buildCounselingGraph>;
