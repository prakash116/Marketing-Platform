/**
 * Money is stored as integer paise and may use `BigInt` columns. `JSON.stringify` throws on
 * bigint by default, so serialise it as a string (safe for values above 2^53).
 */
declare global {
  interface BigInt {
    toJSON(): string;
  }
}

if (typeof BigInt.prototype.toJSON !== "function") {
  BigInt.prototype.toJSON = function toJSON(this: bigint) {
    return this.toString();
  };
}

export {};
