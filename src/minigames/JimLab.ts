// Jim Lab (hidden Jim mode): Dad Lab's terminal bench, asking computer-science and C++ questions
// (src/math/jim.ts) on the separate Jim ladder, with squirrel-themed cheers.
import { miniGameSceneKey, Problem } from '../types';
import { DadLabScene } from './DadLab';
import { JimDeck, generateJimProblem } from '../math/jim';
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
  private jimDeck = new JimDeck();

  constructor() {
    super(miniGameSceneKey('jimLab'));
  }

  init(data: Parameters<DadLabScene['init']>[0]) {
    super.init(data);
    this.jimDeck = new JimDeck();
  }

  protected makeProblem(): Problem {
    const level = session.jimLevelIn(this.cfg.zone);
    if (debugRefs.dadTopic) {
      const topic = debugRefs.dadTopic;
      debugRefs.dadTopic = null;
      return generateJimProblem(level, this.rng, { topic });
    }
    return this.jimDeck.next(level, this.rng);
  }

  protected recordProblem(_p: Problem, firstTry: boolean): -1 | 0 | 1 {
    return session.recordJimAnswer(firstTry);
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
