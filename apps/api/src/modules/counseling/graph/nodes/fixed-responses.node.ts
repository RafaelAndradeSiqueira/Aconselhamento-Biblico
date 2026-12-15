import { CRISIS_TEXT, CRISIS_VERSE, OFF_TOPIC_TEXT } from '../../safety/templates.js';
import { formatReference, type CounselingDeps, type CounselingState, type CounselingUpdate } from '../counseling.state.js';

export const crisisNode =
  (deps: CounselingDeps) =>
  async (_state: CounselingState): Promise<CounselingUpdate> => {
    const [verses] = await deps.verses([CRISIS_VERSE]).catch(() => [[]]);
    const bookName = deps.bookName(CRISIS_VERSE.book);

    return {
      result: {
        kind: 'crisis',
        text: CRISIS_TEXT,
        verse: verses?.length
          ? {
              passageId: `${CRISIS_VERSE.book}.${CRISIS_VERSE.chapter}.${CRISIS_VERSE.verseStart}-${CRISIS_VERSE.verseEnd}`,
              reference: formatReference(bookName, CRISIS_VERSE.chapter, CRISIS_VERSE.verseStart, CRISIS_VERSE.verseEnd),
              verseStart: CRISIS_VERSE.verseStart,
              verseEnd: CRISIS_VERSE.verseEnd,
              why: null,
              verses,
            }
          : null,
      },
    };
  };

export const offTopicNode = () => (): CounselingUpdate => ({ result: { kind: 'off_topic', text: OFF_TOPIC_TEXT } });
