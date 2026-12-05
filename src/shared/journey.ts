// The journey rules (DAY-9.3 to DAY-9.6, DAY-9.9), apart from the SDK so they can be tested: one journey
// per sitting, progress that only moves forward, a fixed list of action names, and nothing that blocks play.

/** The only action names that leave the app (DAY-9.4); the server forwards no others (DAY-9.7). */
export const JOURNEY_ACTIONS = [
  'dig',
  'hunt_end',
  'give_up',
  'bury',
  'chart_submitted',
  'share',
  'challenge',
  'boards',
] as const;
export type JourneyAction = (typeof JOURNEY_ACTIONS)[number];

/** The slice of the SDK's browser telemetry client the game uses (@devvit/analytics). */
export type JourneyClient = {
  getActiveJourneyId(): string | undefined;
  appReady(): Promise<unknown>;
  /** `journeyId` is '' when Reddit started no journey. */
  startJourney(): Promise<{ journeyId: string }>;
  progress(input: { progress: number; action?: string }): Promise<unknown>;
  interaction(input: { action: string }): Promise<unknown>;
  endJourney(input: {
    complete: boolean;
    game: { win: boolean; score: number };
  }): Promise<unknown>;
};

export const createJourneys = (tel: () => JourneyClient) => {
  // Calls run one after another, so "start" has its id before any progress or end uses it.
  let queue: Promise<unknown> = Promise.resolve();
  // Reddit started no journey (DAY-9.9): this app version isn't recorded, so stop for this open.
  // Otherwise the SDK asks for a new start before every event, and its router answers each with a 500.
  let refused = false;
  const send = (call: () => Promise<unknown>): void => {
    // Telemetry must never block or break play (DAY-9.6): blocked storage or a refused call is fine.
    queue = queue
      .then(() => (refused ? undefined : call()))
      .catch(() => undefined);
  };

  const active = (): boolean => {
    try {
      return (tel().getActiveJourneyId() ?? '') !== '';
    } catch {
      return false;
    }
  };

  let readySent = false;
  let running = false;
  let best = 0;
  let win = false;
  let score = 0;

  const progress = (p: number, action: JourneyAction): void => {
    // Progress only moves forward within a sitting, and never reaches 1 before the end.
    best = Math.min(Math.max(best, p), 0.95);
    const value = best;
    send(() => tel().progress({ progress: value, action }));
  };

  const finish = (): void => {
    const game = { win, score };
    send(() => tel().endJourney({ complete: true, game }));
    running = false;
    best = 0;
    win = false;
    score = 0;
  };

  return {
    /** The first screen with the day's data is up (DAY-9.2). Once per open. */
    appReady: (): void => {
      if (readySent) return;
      readySent = true;
      send(() => tel().appReady());
    },

    /** A hunt started or resumed (DAY-9.3): one journey per sitting. */
    huntStarted: (): void => {
      if (running) return;
      running = true;
      // Decided in the queue, after any earlier end has gone out; a reload keeps its journey.
      send(async () => {
        if (active()) return;
        const { journeyId } = await tel().startJourney();
        if (journeyId === '') refused = true;
      });
    },

    /** A shovel was used; up to 0.5 for a hunt's three shovels (DAY-9.4). */
    dug: (shovelsUsed: number): void => {
      if (!running) return;
      progress((Math.min(Math.max(shovelsUsed, 0), 3) / 3) * 0.5, 'dig');
    },

    /**
     * The hunt's reveal. When the day's chart is already in, the sitting ends here (DAY-9.5).
     */
    huntEnded: (
      r: { found: boolean; gold: number; gaveUp: boolean },
      alreadyCharted: boolean
    ): void => {
      if (!running) return;
      if (r.found) win = true;
      score += Math.max(0, Math.round(r.gold));
      progress(0.5, r.gaveUp ? 'give_up' : 'hunt_end');
      if (alreadyCharted) finish();
    },

    buried: (): void => {
      if (running) progress(0.75, 'bury');
    },

    /** The day's chart is in: the sitting is complete (DAY-9.5). */
    chartSubmitted: (): void => {
      if (!running) return;
      progress(0.95, 'chart_submitted');
      finish();
    },

    /** Optional extras after or during play; counted, never required. */
    did: (action: 'share' | 'challenge' | 'boards'): void => {
      send(() => tel().interaction({ action }));
    },
  };
};

export type Journeys = ReturnType<typeof createJourneys>;
