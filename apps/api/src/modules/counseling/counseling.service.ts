import { Inject, Injectable, Logger, type OnModuleInit } from '@nestjs/common';
import { LLM_CLIENT, type LlmClient, type Usage } from '../../ai/llm/llm.types.js';
import type { HistoryTurn } from '../../ai/prompts/followup.prompt.js';
import { BibleService } from '../bible/bible.service.js';
import { BibleSearchService } from '../bible/search/bible-search.service.js';
import type { ThemeSlug } from '../bible/themes.js';
import { buildCounselingGraph, type CounselingGraph } from './graph/counseling.graph.js';
import type { CounselingDeps, CounselingResult, CounselingState } from './graph/counseling.state.js';
import { buildAliasIndex } from './validation/bible-references.js';

export const COUNSELING_STAGES = ['triagem', 'entendendo', 'buscando', 'escrevendo', 'conferindo'] as const;
export type CounselingStage = (typeof COUNSELING_STAGES)[number];

export interface CounselingRun {
  result: CounselingResult;
  usage: Usage;
  attempts: number;
  triage: 'regra' | 'llm' | 'padrao' | null;
  themes: ThemeSlug[];
  model: string;
  durationMs: number;
}

const stageOf = (state: CounselingState): CounselingStage => {
  if (!state.triage) return 'triagem';
  if (!state.understanding) return 'entendendo';
  if (!state.passages.length) return 'buscando';
  if (!state.draft) return 'escrevendo';

  return 'conferindo';
};

@Injectable()
export class CounselingService implements OnModuleInit {
  private readonly logger = new Logger(CounselingService.name);
  private deps!: Omit<CounselingDeps, 'llm'>;
  private readonly graphs = new Map<string, CounselingGraph>();
  private attribution = '';

  constructor(
    @Inject(LLM_CLIENT) private readonly llm: LlmClient,
    private readonly bibleService: BibleService,
    private readonly searchService: BibleSearchService,
  ) {}

  async onModuleInit() {
    const [books, attribution] = await Promise.all([this.bibleService.listBooks(), this.bibleService.getAttribution()]);
    const names = new Map(books.map((book) => [book.code, book.name]));

    this.attribution = attribution;
    this.deps = {
      search: (options) => this.searchService.search(options),
      verses: (ranges) => this.bibleService.getVerseRanges(ranges),
      aliases: buildAliasIndex(books),
      bookName: (code) => names.get(code) ?? code,
    };
  }

  private graphFor(model?: string) {
    const llm = model && this.llm.withModel ? this.llm.withModel(model) : this.llm;
    let graph = this.graphs.get(llm.model);

    if (!graph) {
      graph = buildCounselingGraph({ ...this.deps, llm });
      this.graphs.set(llm.model, graph);
    }

    return { graph, llm };
  }

  get bibleAttribution() {
    return this.attribution;
  }

  get model() {
    return this.llm.model;
  }

  async run(input: { message: string; history?: HistoryTurn[]; model?: string }, onStage?: (stage: CounselingStage) => unknown): Promise<CounselingRun> {
    const startedAt = Date.now();
    let state: CounselingState | null = null;
    let lastStage: CounselingStage | null = null;
    const { graph, llm } = this.graphFor(input.model);

    for await (const snapshot of await graph.stream({ message: input.message, history: input.history ?? [] }, { streamMode: 'values' })) {
      state = snapshot as CounselingState;
      const stage = stageOf(state);

      if (onStage && stage !== lastStage && !state.result) {
        lastStage = stage;
        await onStage(stage);
      }
    }

    if (!state?.result) throw new Error('O grafo terminou sem resultado');
    const durationMs = Date.now() - startedAt;

    this.logger.log(
      `aconselhamento: ${state.result.kind} | triagem=${state.triage?.source ?? '-'} | modelo=${llm.model} | tentativas=${state.attempts} | tokens=${state.usage.inputTokens}+${state.usage.outputTokens} | ${durationMs}ms${state.notes.length ? ` | ${state.notes.join('; ')}` : ''}`,
    );

    return {
      result: state.result,
      usage: state.usage,
      attempts: state.attempts,
      triage: state.triage?.source ?? null,
      themes: state.understanding?.themes ?? [],
      model: llm.model,
      durationMs,
    };
  }
}
