// Jim Lab (hidden Jim mode): Dad Lab's terminal bench, asking multiple-choice C++ quiz, find-the-bug
// and what-prints questions from a hand-written bank (src/math/jim.ts) on the separate Jim ladder,
// with squirrel-themed cheers.
import { miniGameSceneKey, Problem } from '../types';
import { DadLabScene } from './DadLab';
import { generateJimProblem, jimDeck } from '../math/jim';
import { debugRefs } from '../core/debug';
import { session } from '../core/session';

const JIM_CHEERS = [
  'Compiles first try!',
  'Zero warnings!',
  'Squirrels: 0, Jim: 1',
  'No undefined behavior!',
  'Segfault-free!',
  'That one goes in the nut jar!',
  'Clean build, Jim!',
  'The squirrels are impressed.',
];

export class JimLabScene extends DadLabScene {
  protected readonly title: string = 'Jim Lab';
  constructor() {
    super(miniGameSceneKey('jimLab'));
  }

  protected makeProblem(): Problem {
    const level = session.jimLevelIn(this.cfg.zone);
    if (debugRefs.dadTopic) {
      const topic = debugRefs.dadTopic;
      debugRefs.dadTopic = null;
      return generateJimProblem(level, this.rng, { topic });
    }
    return jimDeck.next(level, this.rng);
  }

  protected recordProblem(_p: Problem, firstTry: boolean): -1 | 0 | 1 {
    return session.recordJimAnswer(firstTry, this.cfg.zone);
  }

  protected levelLabel(): string {
    return `Jim Lv ${session.jimLevelIn(this.cfg.zone)}`;
  }

  protected cheers(): string[] {
    return JIM_CHEERS;
  }

  /** Jim answers by picking one of four choices (A-D). */
  protected multipleChoice(): boolean {
    return true;
  }

  protected codeLang(): string {
    return 'C++';
  }
}
