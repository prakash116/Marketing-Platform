import { CONTRACT_TRANSITIONS, type ContractStatus, ErrorCode } from "@aurevia/shared";
import { HttpStatus } from "@nestjs/common";
import { AppException } from "../../common/exceptions/app.exception";

/**
 * Throws unless `from -> to` is a valid edge in `CONTRACT_TRANSITIONS` (the single table shared
 * with the frontend, which uses the same table to decide which actions to show). Every service
 * method that changes a Contract's status calls this first, so an invalid transition is caught
 * here rather than becoming a silently-wrong status in the database.
 */
export function assertTransition(from: ContractStatus, to: ContractStatus): void {
  const allowed = CONTRACT_TRANSITIONS[from];
  if (!allowed.includes(to)) {
    throw new AppException(
      HttpStatus.UNPROCESSABLE_ENTITY,
      ErrorCode.CONTRACT_INVALID_STATUS,
      `Contract cannot move from ${from} to ${to}`,
    );
  }
}
