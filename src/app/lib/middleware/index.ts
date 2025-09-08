/**
 * API Middleware
 *
 * Error handling and validation middleware for Next.js API routes
 */

import { type NextRequest, NextResponse } from "next/server";
import { ZodError, type z } from "zod";

export interface ApiError {
	message: string;
	code: string;
	statusCode: number;
	details?: unknown;
}

export type ApiResult<T = unknown> = {
	data?: T;
	error?: ApiError;
	success: boolean;
};

export type ApiHandler<T = unknown> = (
	req: NextRequest,
	context?: { params?: Record<string, string> },
) => Promise<ApiResult<T>>;

/**
 * Standard API error codes
 */
export const API_ERRORS = {
	// Client errors (4xx)
	BAD_REQUEST: { code: "BAD_REQUEST", statusCode: 400, message: "Bad request" },
	UNAUTHORIZED: {
		code: "UNAUTHORIZED",
		statusCode: 401,
		message: "Unauthorized",
	},
	FORBIDDEN: { code: "FORBIDDEN", statusCode: 403, message: "Forbidden" },
	NOT_FOUND: {
		code: "NOT_FOUND",
		statusCode: 404,
		message: "Resource not found",
	},
	METHOD_NOT_ALLOWED: {
		code: "METHOD_NOT_ALLOWED",
		statusCode: 405,
		message: "Method not allowed",
	},
	VALIDATION_ERROR: {
		code: "VALIDATION_ERROR",
		statusCode: 422,
		message: "Validation failed",
	},
	RATE_LIMIT: {
		code: "RATE_LIMIT",
		statusCode: 429,
		message: "Too many requests",
	},

	// Server errors (5xx)
	INTERNAL_ERROR: {
		code: "INTERNAL_ERROR",
		statusCode: 500,
		message: "Internal server error",
	},
	DATABASE_ERROR: {
		code: "DATABASE_ERROR",
		statusCode: 500,
		message: "Database error",
	},
	SERVICE_UNAVAILABLE: {
		code: "SERVICE_UNAVAILABLE",
		statusCode: 503,
		message: "Service unavailable",
	},
} as const;

/**
 * Create an API error
 */
export function createApiError(
	error: keyof typeof API_ERRORS,
	customMessage?: string,
	details?: unknown,
): ApiError {
	const errorDef = API_ERRORS[error];
	return {
		...errorDef,
		message: customMessage || errorDef.message,
		details,
	};
}

/**
 * Create successful API response
 */
export function createApiSuccess<T>(data: T): ApiResult<T> {
	return {
		data,
		success: true,
	};
}

/**
 * Create error API response
 */
export function createApiErrorResponse(error: ApiError): ApiResult {
	return {
		error,
		success: false,
	};
}

/**
 * Convert error to API error
 */
export function toApiError(error: unknown): ApiError {
	// Zod validation errors
	if (error instanceof ZodError) {
		return createApiError("VALIDATION_ERROR", "Validation failed", {
			issues: error.issues.map((issue) => ({
				path: issue.path.join("."),
				message: issue.message,
				code: issue.code,
			})),
		});
	}

	// Standard errors
	if (error instanceof Error) {
		// Check for specific error messages/types
		if (error.message.includes("UNIQUE constraint failed")) {
			return createApiError(
				"BAD_REQUEST",
				"Resource already exists",
				error.message,
			);
		}

		if (error.message.includes("FOREIGN KEY constraint failed")) {
			return createApiError("BAD_REQUEST", "Invalid reference", error.message);
		}

		if (error.message.includes("NOT NULL constraint failed")) {
			return createApiError(
				"BAD_REQUEST",
				"Missing required field",
				error.message,
			);
		}

		if (
			error.message.includes("not found") ||
			error.message.includes("Not found")
		) {
			return createApiError("NOT_FOUND", error.message);
		}

		// Database connection errors
		if (
			error.message.includes("SQLITE") ||
			error.message.includes("database")
		) {
			return createApiError(
				"DATABASE_ERROR",
				"Database operation failed",
				error.message,
			);
		}

		return createApiError("INTERNAL_ERROR", error.message);
	}

	// Unknown errors
	return createApiError(
		"INTERNAL_ERROR",
		"An unexpected error occurred",
		error,
	);
}

/**
 * Error handling middleware wrapper for API routes
 */
export function withErrorHandler<T = unknown>(handler: ApiHandler<T>) {
	return async (
		req: NextRequest,
		context?: { params?: Record<string, string> },
	): Promise<NextResponse> => {
		try {
			const result = await handler(req, context);

			if (result.success && result.data !== undefined) {
				return NextResponse.json(result, { status: 200 });
			}

			if (!result.success && result.error) {
				return NextResponse.json(result, { status: result.error.statusCode });
			}

			// Fallback for missing data/error
			const fallbackError = createApiError(
				"INTERNAL_ERROR",
				"Invalid response format",
			);
			return NextResponse.json(createApiErrorResponse(fallbackError), {
				status: fallbackError.statusCode,
			});
		} catch (error) {
			const apiError = toApiError(error);
			const errorResponse = createApiErrorResponse(apiError);

			// Log server errors
			if (apiError.statusCode >= 500) {
				console.error("API Error:", {
					error: apiError,
					url: req.url,
					method: req.method,
					timestamp: new Date().toISOString(),
				});
			}

			return NextResponse.json(errorResponse, { status: apiError.statusCode });
		}
	};
}

/**
 * Validation middleware for request bodies
 */
export function withValidation<T>(schema: z.ZodSchema<T>) {
	return (
		handler: (
			req: NextRequest,
			validatedData: T,
			context?: { params?: Record<string, string> },
		) => Promise<ApiResult>,
	) => {
		return async (
			req: NextRequest,
			context?: { params?: Record<string, string> },
		): Promise<ApiResult> => {
			try {
				let requestData: unknown;

				// Parse request body based on content type
				const contentType = req.headers.get("content-type") || "";

				if (contentType.includes("application/json")) {
					requestData = await req.json();
				} else if (contentType.includes("application/x-www-form-urlencoded")) {
					const formData = await req.formData();
					requestData = Object.fromEntries(formData.entries());
				} else if (contentType.includes("multipart/form-data")) {
					const formData = await req.formData();
					const data: Record<string, unknown> = {};

					for (const [key, value] of formData.entries()) {
						if (value instanceof File) {
							data[key] = value;
						} else {
							// Try to parse JSON values
							try {
								data[key] = JSON.parse(value);
							} catch {
								data[key] = value;
							}
						}
					}

					requestData = data;
				} else {
					// For GET requests, use query parameters
					if (req.method === "GET") {
						const { searchParams } = new URL(req.url);
						requestData = Object.fromEntries(searchParams.entries());
					} else {
						requestData = {};
					}
				}

				// Validate data
				const validatedData = schema.parse(requestData);

				// Call handler with validated data
				return await handler(req, validatedData, context);
			} catch (error) {
				const apiError = toApiError(error);
				return createApiErrorResponse(apiError);
			}
		};
	};
}

/**
 * Method validation middleware
 */
export function withMethods(allowedMethods: string[]) {
	return <T>(handler: ApiHandler<T>) => {
		return async (
			req: NextRequest,
			context?: { params?: Record<string, string> },
		): Promise<ApiResult<T>> => {
			if (!allowedMethods.includes(req.method || "")) {
				const error = createApiError(
					"METHOD_NOT_ALLOWED",
					`Method ${req.method} not allowed. Allowed methods: ${allowedMethods.join(", ")}`,
				);
				return createApiErrorResponse(error);
			}

			return await handler(req, context);
		};
	};
}

/**
 * Rate limiting middleware (basic implementation)
 */
const requestCounts = new Map<string, { count: number; resetTime: number }>();

export function withRateLimit(requestsPerMinute: number = 60) {
	return <T>(handler: ApiHandler<T>) => {
		return async (
			req: NextRequest,
			context?: { params?: Record<string, string> },
		): Promise<ApiResult<T>> => {
			// Use IP address as identifier (in production, consider using user ID)
			const identifier =
				req.ip || req.headers.get("x-forwarded-for") || "unknown";
			const now = Date.now();
			const windowMs = 60 * 1000; // 1 minute

			const current = requestCounts.get(identifier);

			if (!current || now > current.resetTime) {
				// Reset or initialize counter
				requestCounts.set(identifier, {
					count: 1,
					resetTime: now + windowMs,
				});
			} else {
				// Increment counter
				current.count++;

				if (current.count > requestsPerMinute) {
					const error = createApiError(
						"RATE_LIMIT",
						`Rate limit exceeded. Maximum ${requestsPerMinute} requests per minute.`,
					);
					return createApiErrorResponse(error);
				}

				requestCounts.set(identifier, current);
			}

			return await handler(req, context);
		};
	};
}

/**
 * CORS middleware
 */
export function withCors(
	options: {
		origin?: string | string[];
		methods?: string[];
		allowedHeaders?: string[];
		credentials?: boolean;
	} = {},
) {
	const {
		origin = "*",
		methods = ["GET", "POST", "PUT", "DELETE", "OPTIONS"],
		allowedHeaders = ["Content-Type", "Authorization"],
		credentials = false,
	} = options;

	return <T>(handler: ApiHandler<T>) => {
		return async (
			req: NextRequest,
			context?: { params?: Record<string, string> },
		): Promise<ApiResult<T>> => {
			// For OPTIONS requests, return CORS headers
			if (req.method === "OPTIONS") {
				const response = new NextResponse(null, { status: 200 });

				if (Array.isArray(origin)) {
					const requestOrigin = req.headers.get("origin");
					if (requestOrigin && origin.includes(requestOrigin)) {
						response.headers.set("Access-Control-Allow-Origin", requestOrigin);
					}
				} else {
					response.headers.set("Access-Control-Allow-Origin", origin);
				}

				response.headers.set(
					"Access-Control-Allow-Methods",
					methods.join(", "),
				);
				response.headers.set(
					"Access-Control-Allow-Headers",
					allowedHeaders.join(", "),
				);

				if (credentials) {
					response.headers.set("Access-Control-Allow-Credentials", "true");
				}

				return createApiSuccess(null);
			}

			return await handler(req, context);
		};
	};
}

/**
 * Compose multiple middleware
 */
export function compose<T>(
	...middlewares: Array<(handler: ApiHandler<T>) => ApiHandler<T>>
) {
	return (handler: ApiHandler<T>): ApiHandler<T> => {
		return middlewares.reduceRight(
			(acc, middleware) => middleware(acc),
			handler,
		);
	};
}
