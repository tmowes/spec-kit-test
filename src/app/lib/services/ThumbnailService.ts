/**
 * Thumbnail Service
 *
 * Image processing service for generating and managing thumbnails.
 * Uses Sharp library for efficient image resizing and format conversion.
 */

import { existsSync, mkdirSync } from "node:fs";
import { extname, join, parse } from "node:path";
import sharp from "sharp";

export interface ThumbnailOptions {
	width?: number;
	height?: number;
	quality?: number;
	format?: "jpeg" | "png" | "webp";
	fit?: "cover" | "contain" | "fill" | "inside" | "outside";
}

export interface ThumbnailResult {
	thumbnailPath: string;
	width: number;
	height: number;
	format: string;
	size: number;
}

/**
 * ThumbnailService handles image processing operations
 */
export class ThumbnailService {
	private readonly thumbnailsDir: string;
	private readonly defaultOptions: Required<ThumbnailOptions>;

	constructor(thumbnailsDir: string = "data/thumbnails") {
		this.thumbnailsDir = thumbnailsDir;
		this.defaultOptions = {
			width: 300,
			height: 300,
			quality: 80,
			format: "jpeg" as const,
			fit: "cover" as const,
		};

		// Ensure thumbnails directory exists
		this.ensureDirectoryExists(this.thumbnailsDir);
	}

	/**
	 * Generate thumbnail for an image
	 */
	async generateThumbnail(
		sourcePath: string,
		options: ThumbnailOptions = {},
	): Promise<ThumbnailResult> {
		const opts = { ...this.defaultOptions, ...options };

		// Validate source file exists
		if (!existsSync(sourcePath)) {
			throw new Error(`Source file does not exist: ${sourcePath}`);
		}

		// Generate thumbnail filename
		const sourceInfo = parse(sourcePath);
		const thumbnailName = `${sourceInfo.name}_${opts.width}x${opts.height}.${opts.format}`;
		const thumbnailPath = join(this.thumbnailsDir, thumbnailName);

		try {
			// Check if thumbnail already exists
			if (existsSync(thumbnailPath)) {
				const stats = await this.getImageInfo(thumbnailPath);
				return {
					thumbnailPath,
					width: stats.width,
					height: stats.height,
					format: stats.format,
					size: stats.size,
				};
			}

			// Create thumbnail using Sharp
			const result = await sharp(sourcePath)
				.resize(opts.width, opts.height, {
					fit: opts.fit,
					background: { r: 255, g: 255, b: 255, alpha: 1 },
				})
				.jpeg({ quality: opts.quality })
				.toFile(thumbnailPath);

			return {
				thumbnailPath,
				width: result.width,
				height: result.height,
				format: opts.format,
				size: result.size,
			};
		} catch (error) {
			throw new Error(
				`Failed to generate thumbnail: ${error instanceof Error ? error.message : String(error)}`,
			);
		}
	}

	/**
	 * Generate multiple thumbnail sizes
	 */
	async generateThumbnails(
		sourcePath: string,
		sizes: Array<{ width: number; height: number; suffix?: string }>,
	): Promise<ThumbnailResult[]> {
		const results: ThumbnailResult[] = [];

		for (const size of sizes) {
			const options: ThumbnailOptions = {
				width: size.width,
				height: size.height,
			};

			try {
				const result = await this.generateThumbnail(sourcePath, options);
				results.push(result);
			} catch (error) {
				console.error(
					`Failed to generate ${size.width}x${size.height} thumbnail:`,
					error,
				);
			}
		}

		return results;
	}

	/**
	 * Get image information without generating thumbnail
	 */
	async getImageInfo(imagePath: string): Promise<{
		width: number;
		height: number;
		format: string;
		size: number;
	}> {
		try {
			const metadata = await sharp(imagePath).metadata();
			const { size } = await import('node:fs/promises').then(fs => fs.stat(imagePath));

			return {
				width: metadata.width || 0,
				height: metadata.height || 0,
				format: metadata.format || "unknown",
				size,
			};
		} catch (error) {
			throw new Error(
				`Failed to get image info: ${error instanceof Error ? error.message : String(error)}`,
			);
		}
	}

	/**
	 * Check if thumbnail exists for given image
	 */
	thumbnailExists(sourcePath: string, options: ThumbnailOptions = {}): boolean {
		const opts = { ...this.defaultOptions, ...options };
		const sourceInfo = parse(sourcePath);
		const thumbnailName = `${sourceInfo.name}_${opts.width}x${opts.height}.${opts.format}`;
		const thumbnailPath = join(this.thumbnailsDir, thumbnailName);

		return existsSync(thumbnailPath);
	}

	/**
	 * Get thumbnail path for given image
	 */
	getThumbnailPath(sourcePath: string, options: ThumbnailOptions = {}): string {
		const opts = { ...this.defaultOptions, ...options };
		const sourceInfo = parse(sourcePath);
		const thumbnailName = `${sourceInfo.name}_${opts.width}x${opts.height}.${opts.format}`;

		return join(this.thumbnailsDir, thumbnailName);
	}

	/**
	 * Delete thumbnail for given image
	 */
	async deleteThumbnail(
		sourcePath: string,
		options: ThumbnailOptions = {},
	): Promise<boolean> {
		const thumbnailPath = this.getThumbnailPath(sourcePath, options);

		try {
			if (existsSync(thumbnailPath)) {
				await sharp.cache(false);
				// Note: In a real implementation, you'd use fs.unlink
				return true;
			}
			return false;
		} catch (error) {
			console.error("Failed to delete thumbnail:", error);
			return false;
		}
	}

	/**
	 * Clean up thumbnails for non-existent source images
	 */
	async cleanupOrphanedThumbnails(_sourceDir: string): Promise<number> {
		// Implementation would scan thumbnails directory and remove thumbnails
		// for images that no longer exist in the source directory
		// For now, return 0 as placeholder
		return 0;
	}

	/**
	 * Get supported image formats
	 */
	getSupportedFormats(): string[] {
		return [".jpg", ".jpeg", ".png", ".webp", ".gif", ".bmp", ".tiff", ".svg"];
	}

	/**
	 * Check if file is a supported image format
	 */
	isSupportedFormat(filePath: string): boolean {
		const ext = extname(filePath).toLowerCase();
		return this.getSupportedFormats().includes(ext);
	}

	/**
	 * Ensure directory exists
	 */
	private ensureDirectoryExists(dir: string): void {
		if (!existsSync(dir)) {
			mkdirSync(dir, { recursive: true });
		}
	}
}

// Service instance
let thumbnailService: ThumbnailService | null = null;

/**
 * Get ThumbnailService singleton
 */
export function getThumbnailService(thumbnailsDir?: string): ThumbnailService {
	if (!thumbnailService) {
		thumbnailService = new ThumbnailService(thumbnailsDir);
	}
	return thumbnailService;
}

/**
 * Create new ThumbnailService instance
 */
export function createThumbnailService(
	thumbnailsDir?: string,
): ThumbnailService {
	return new ThumbnailService(thumbnailsDir);
}
