import { HttpStatus } from "@nestjs/common";
import { ErrorCode } from "@aurevia/shared";
import { AppException } from "../exceptions/app.exception";

/**
 * Reusable ownership enforcement.
 *
 * The safe pattern is to make the owner part of the *query* rather than to load
 * a row and compare afterwards: a scoped query cannot be raced, and it cannot be
 * forgotten halfway through a transaction. These helpers wrap that pattern so
 * every module enforces it the same way, and so a missing row and a row owned by
 * someone else are indistinguishable from outside.
 *
 * Note it answers 404, never 403: telling a caller "this exists but is not
 * yours" confirms the id exists, which is an enumeration oracle.
 */

export interface OwnedScope {
  /** The column that holds the owner, e.g. `creatorId` or `userId`. */
  ownerField: string;
  ownerId: string;
}

/** `where` clause that can only ever match rows belonging to `ownerId`. */
export function ownedWhere(
  id: string,
  { ownerField, ownerId }: OwnedScope,
): Record<string, string> {
  return { id, [ownerField]: ownerId };
}

/**
 * Asserts a scoped lookup found something. Pass the result of a query that was
 * already narrowed with `ownedWhere`.
 */
export function assertOwned<T>(row: T | null | undefined, resource: string): T {
  if (row === null || row === undefined) throw notFoundFor(resource);
  return row;
}

/** Asserts a scoped `updateMany`/`deleteMany` actually touched a row. */
export function assertOwnedCount(result: { count: number }, resource: string): void {
  if (result.count === 0) throw notFoundFor(resource);
}

function notFoundFor(resource: string): AppException {
  return new AppException(HttpStatus.NOT_FOUND, ErrorCode.NOT_FOUND, `${resource} not found`);
}
