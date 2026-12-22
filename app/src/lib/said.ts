/** Whose words a fact or an event is read from, and whether its date is in the lines cited. */
export type Said = { role: string; speaker: string };

const SAID: Record<string, string> = { QUESTION: 'question', DEFENCE: 'Defence Counsel', PROSECUTION: 'Prosecution', COURT: 'the Court', OTHER: 'said in court' };

/** The witness, or who else spoke the words, during the witness's testimony. */
export const saidLine = (said: Said | undefined, witness: string) =>
  !said || said.role === 'WITNESS' ? witness
    : said.role === 'ACCUSED' ? 'the Accused, his own account'
    : `${said.role === 'QUESTION' ? 'a question' : said.speaker || SAID[said.role]}, not the witness's words (testimony of ${witness})`;

/** Shown after a date that is not in the cited lines (pipeline/build-graph.mjs, dateBasis). */
export const dateNote = (basis: string | null | undefined) => (basis === 'CONTEXT' ? 'date not in the lines cited' : '');
