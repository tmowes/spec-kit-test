/**
 * File Watch Service
 *
 * Directory monitoring service for detecting new photos.
 * Watches directories and automatically imports new image files.
 */

import { existsSync, type FSWatcher, watch } from "node:fs";
import { readdir, stat } from "node:fs/promises";
import { extname, join } from "node:path";
import { PhotoService } from "./PhotoService";

export interface FileWatchOptions {
	recursive?: boolean;
	ignoreInitial?: boolean;
	extensions?: string[];
	debounceMs?: number;
}

export interface WatchedDirectory {
	path: string;
	options: FileWatchOptions;
	watcher: FSWatcher;
}

export type FileWatchEventType = "add" | "change" | "unlink";

export interface FileWatchEvent {
	type: FileWatchEventType;
	path: string;
	stats?: {
		size: number;
		mtime: Date;
		isDirectory: boolean;
	};
}

export type FileWatchCallback = (event: FileWatchEvent) => void | Promise<void>;

/**
 * FileWatchService handles directory monitoring and automatic photo import
 */
export class FileWatchService {
	private readonly watchedDirs = new Map<string, WatchedDirectory>();
	private readonly photoService: PhotoService;
	private readonly callbacks = new Set<FileWatchCallback>();
	private readonly defaultOptions: Required<FileWatchOptions>;

	constructor(photoService?: PhotoService) {
		this.photoService = photoService || new PhotoService();
		this.defaultOptions = {
			recursive: true,
			ignoreInitial: false,
			extensions: [".jpg", ".jpeg", ".png", ".gif", ".bmp", ".webp", ".tiff"],
			debounceMs: 1000,
		};
	}

	/**
	 * Start watching a directory for new photos
	 */
	async watchDirectory(
		dirPath: string,
		options: FileWatchOptions = {},
	): Promise<void> {
		if (!existsSync(dirPath)) {
			throw new Error(`Directory does not exist: ${dirPath}`);
		}

		const opts = { ...this.defaultOptions, ...options };

		// Stop watching if already watching
		if (this.watchedDirs.has(dirPath)) {
			await this.unwatchDirectory(dirPath);
		}

		try {
			const watcher = watch(
				dirPath,
				{ recursive: opts.recursive },
				(eventType, filename) => {
					if (!filename) return;

					const fullPath = join(dirPath, filename);
					this.handleFileEvent(eventType, fullPath, opts);
				},
			);

			this.watchedDirs.set(dirPath, {
				path: dirPath,
				options: opts,
				watcher,
			});

			// Scan existing files if not ignoring initial
			if (!opts.ignoreInitial) {
				await this.scanDirectory(dirPath, opts);
			}
		} catch (error) {
			throw new Error(
				`Failed to watch directory ${dirPath}: ${error instanceof Error ? error.message : String(error)}`,
			);
		}
	}

	/**
	 * Stop watching a directory
	 */
	async unwatchDirectory(dirPath: string): Promise<boolean> {
		const watchedDir = this.watchedDirs.get(dirPath);
		if (!watchedDir) {
			return false;
		}

		try {
			watchedDir.watcher.close();
			this.watchedDirs.delete(dirPath);
			return true;
		} catch (error) {
			console.error(`Error closing watcher for ${dirPath}:`, error);
			return false;
		}
	}

	/**
	 * Stop watching all directories
	 */
	async unwatchAll(): Promise<void> {
		const promises = Array.from(this.watchedDirs.keys()).map((path) =>
			this.unwatchDirectory(path),
		);
		await Promise.all(promises);
	}

	/**
	 * Get list of watched directories
	 */
	getWatchedDirectories(): string[] {
		return Array.from(this.watchedDirs.keys());
	}

	/**
	 * Add callback for file events
	 */
	onFileEvent(callback: FileWatchCallback): void {
		this.callbacks.add(callback);
	}

	/**
	 * Remove callback for file events
	 */
	offFileEvent(callback: FileWatchCallback): void {
		this.callbacks.delete(callback);
	}

	/**
	 * Manually scan directory for new photos
	 */
	async scanDirectory(
		dirPath: string,
		options: FileWatchOptions = {},
	): Promise<{ imported: number; skipped: number; errors: number }> {
		const opts = { ...this.defaultOptions, ...options };
		let imported = 0;
		let skipped = 0;
		let errors = 0;

		try {
			const files = await this.getImageFiles(dirPath, opts);

			for (const filePath of files) {
				try {
					// Check if photo already exists in database
					const existingPhoto = this.photoService.getByPath(filePath);
					if (existingPhoto) {
						skipped++;
						continue;
					}

					// Import the photo
					await this.photoService.createFromFile(filePath);
					imported++;

					// Emit event
					await this.emitFileEvent({
						type: "add",
						path: filePath,
						stats: await this.getFileStats(filePath),
					});
				} catch (error) {
					errors++;
					console.error(`Failed to import photo ${filePath}:`, error);
				}
			}
		} catch (error) {
			console.error(`Failed to scan directory ${dirPath}:`, error);
			errors++;
		}

		return { imported, skipped, errors };
	}

	/**
	 * Handle file system events
	 */
	private async handleFileEvent(
		eventType: string,
		filePath: string,
		options: FileWatchOptions,
	): Promise<void> {
		try {
			// Check if file is an image we care about
			if (
				!this.isImageFile(
					filePath,
					options.extensions || this.defaultOptions.extensions,
				)
			) {
				return;
			}

			const stats = await this.getFileStats(filePath);
			let watchEventType: FileWatchEventType;

			switch (eventType) {
				case "rename":
					// In Node.js, rename can mean add, delete, or actual rename
					// We need to check if file exists to determine
					watchEventType = existsSync(filePath) ? "add" : "unlink";
					break;
				case "change":
					watchEventType = "change";
					break;
				default:
					watchEventType = "add";
			}

			// Handle the event
			if (watchEventType === "add" && existsSync(filePath)) {
				await this.handlePhotoAdd(filePath);
			} else if (watchEventType === "unlink") {
				await this.handlePhotoRemove(filePath);
			}

			// Emit event to callbacks
			await this.emitFileEvent({
				type: watchEventType,
				path: filePath,
				stats: watchEventType === "unlink" ? undefined : stats,
			});
		} catch (error) {
			console.error(`Error handling file event for ${filePath}:`, error);
		}
	}

	/**
	 * Handle new photo addition
	 */
	private async handlePhotoAdd(filePath: string): Promise<void> {
		try {
			// Check if photo already exists
			const existingPhoto = this.photoService.getByPath(filePath);
			if (existingPhoto) {
				return;
			}

			// Import the photo
			await this.photoService.createFromFile(filePath);
		} catch (error) {
			throw new Error(
				`Failed to add photo ${filePath}: ${error instanceof Error ? error.message : String(error)}`,
			);
		}
	}

	/**
	 * Handle photo removal
	 */
	private async handlePhotoRemove(filePath: string): Promise<void> {
		try {
			// Find photo in database
			const existingPhoto = this.photoService.getByPath(filePath);
			if (!existingPhoto) {
				return;
			}

			// Don't automatically delete from database - let user decide
			// Just log that the file is missing
			console.warn(`Photo file removed: ${filePath} (ID: ${existingPhoto.id})`);
		} catch (error) {
			console.error(`Error handling photo removal for ${filePath}:`, error);
		}
	}

	/**
	 * Get all image files in directory
	 */
	private async getImageFiles(
		dirPath: string,
		options: FileWatchOptions,
	): Promise<string[]> {
		const imageFiles: string[] = [];
		const extensions = options.extensions || this.defaultOptions.extensions;

		const scanDir = async (currentPath: string): Promise<void> => {
			try {
				const entries = await readdir(currentPath, { withFileTypes: true });

				for (const entry of entries) {
					const fullPath = join(currentPath, entry.name);

					if (entry.isDirectory() && options.recursive) {
						await scanDir(fullPath);
					} else if (entry.isFile() && this.isImageFile(fullPath, extensions)) {
						imageFiles.push(fullPath);
					}
				}
			} catch (error) {
				console.error(`Error scanning directory ${currentPath}:`, error);
			}
		};

		await scanDir(dirPath);
		return imageFiles;
	}

	/**
	 * Check if file is an image file
	 */
	private isImageFile(filePath: string, extensions: string[]): boolean {
		const ext = extname(filePath).toLowerCase();
		return extensions.includes(ext);
	}

	/**
	 * Get file statistics
	 */
	private async getFileStats(
		filePath: string,
	): Promise<FileWatchEvent["stats"]> {
		try {
			const stats = await stat(filePath);
			return {
				size: stats.size,
				mtime: stats.mtime,
				isDirectory: stats.isDirectory(),
			};
		} catch (_error) {
			return undefined;
		}
	}

	/**
	 * Emit file event to all callbacks
	 */
	private async emitFileEvent(event: FileWatchEvent): Promise<void> {
		const promises = Array.from(this.callbacks).map(async (callback) => {
			try {
				await callback(event);
			} catch (error) {
				console.error("Error in file event callback:", error);
			}
		});
		await Promise.all(promises);
	}

	/**
	 * Get service status
	 */
	getStatus(): {
		watchedDirectories: number;
		callbacks: number;
		isActive: boolean;
	} {
		return {
			watchedDirectories: this.watchedDirs.size,
			callbacks: this.callbacks.size,
			isActive: this.watchedDirs.size > 0,
		};
	}
}

// Service instance
let fileWatchService: FileWatchService | null = null;

/**
 * Get FileWatchService singleton
 */
export function getFileWatchService(
	photoService?: PhotoService,
): FileWatchService {
	if (!fileWatchService) {
		fileWatchService = new FileWatchService(photoService);
	}
	return fileWatchService;
}

/**
 * Create new FileWatchService instance
 */
export function createFileWatchService(
	photoService?: PhotoService,
): FileWatchService {
	return new FileWatchService(photoService);
}
