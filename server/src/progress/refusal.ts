/** Something the rules forbid right now. Nothing is written, and the site explains the code to the player. */
export class Refusal extends Error {
  override name = "Refusal";
  readonly code: string;

  constructor(code: string) {
    super(code);
    this.code = code;
  }
}
