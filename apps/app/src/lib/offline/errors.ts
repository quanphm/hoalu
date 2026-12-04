import { NonRetriableError } from "@tanstack/offline-transactions";

export const MAX_HTTP_RETRIES = 3;

export type HttpFailure = "retryable" | "terminal";

const RETRYABLE_STATUSES = new Set([401, 403, 408, 425, 429]);

/**
 * Total over every status. Only transport-level, server-side and possibly
 * re-authable failures get another attempt; everything else is terminal —
 * including a 2xx whose body could not be read, where retrying would repeat a
 * write that already landed.
 */
function classifyStatus(status: number): HttpFailure {
	if (RETRYABLE_STATUSES.has(status)) return "retryable";
	if (status >= 500 && status < 600) return "retryable";
	return "terminal";
}

export class HttpError extends Error {
	readonly status: number;
	readonly failure: HttpFailure;

	constructor(status: number, message: string) {
		super(message);
		this.name = "HttpError";
		this.status = status;
		this.failure = classifyStatus(status);
	}
}

/**
 * Classified here because the executor's default retry policy only inspects
 * `error.message`, which no status from this app's API ever carries.
 */
export function toMutationError(status: number, message: string): Error {
	return classifyStatus(status) === "terminal"
		? new NonRetriableError(message)
		: new HttpError(status, message);
}

/**
 * The executor retries a rejected write indefinitely by default, and its queue
 * only ever starts the oldest entry, so an HTTP failure is bounded here;
 * anything that is not an HTTP response (offline, transport blip) keeps the
 * default policy.
 */
export function shouldRetryMutation(error: Error, retryCount: number): boolean | undefined {
	if (!(error instanceof HttpError)) return undefined;
	return error.failure === "retryable" && retryCount < MAX_HTTP_RETRIES;
}

function isRecord(value: unknown): value is Record<string, unknown> {
	return typeof value === "object" && value !== null;
}

function readMessage(value: unknown): string | undefined {
	if (!isRecord(value)) return undefined;
	return typeof value.message === "string" ? value.message : undefined;
}

export async function readApiResponse<T>(response: Response): Promise<T> {
	if (!response.ok) {
		const body: unknown = await response.json().catch(() => null);
		throw toMutationError(
			response.status,
			readMessage(body) ?? `Request failed (${response.status})`,
		);
	}

	const body: unknown = await response.json().catch(() => null);
	if (!isRecord(body) || !("data" in body)) {
		throw toMutationError(
			response.status,
			"Could not read the response. The write may not have been applied.",
		);
	}
	return body.data as T;
}
