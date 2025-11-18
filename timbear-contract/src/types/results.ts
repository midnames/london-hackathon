import { TimbearError } from "./errors";
/**
 * Represents a successful operation result
 */
export interface Success<T> {
  success: true;
  data: T;
}

/**
 * Represents a failed operation result
 */
export interface Failure {
  success: false;
  error: TimbearError;
}

/**
 * Result type for operations that can fail
 */
export type Result<T> = Success<T> | Failure;

/**
 * Create a success result
 */
export function success<T>(data: T): Success<T> {
  return { success: true, data };
}

/**
 * Create a failure result
 */
export function failure(error: TimbearError): Failure {
  return { success: false, error };
}

/**
 *
 */
export async function wrapAsync<T>(fn: () => Promise<T>): Promise<Result<T>> {
  try {
    const data = await fn();
    return success(data);
  } catch (error) {
    if (error instanceof TimbearError) {
      return failure(error);
    }
    return failure(
      new TimbearError(error instanceof Error ? error.message : String(error))
    );
  }
}
