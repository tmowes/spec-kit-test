/**
 * Database Connection and Migration
 *
 * SQLite database setup with better-sqlite3, migrations, and connection management.
 * Based on data-model.md schema specifications.
 */

import { existsSync, mkdirSync } from 'node:fs'
import { join } from 'node:path'
import Database from 'better-sqlite3'

export type DatabaseOptions = {
  path?: string
  readonly?: boolean
  memory?: boolean
  verbose?: boolean
}

/**
 * Database connection singleton
 */
class DatabaseConnection {
  private static instance: DatabaseConnection | null = null
  private database: Database.Database | null = null
  private readonly options: DatabaseOptions

  constructor(options: DatabaseOptions = {}) {
    this.options = {
      path: options.path || join(process.cwd(), 'data', 'photos.db'),
      readonly: options.readonly ?? false,
      memory: options.memory ?? false,
      verbose: options.verbose ?? process.env.NODE_ENV === 'development',
    }
  }

  static getInstance(options?: DatabaseOptions): DatabaseConnection {
    if (!DatabaseConnection.instance) {
      DatabaseConnection.instance = new DatabaseConnection(options)
    }
    return DatabaseConnection.instance
  }

  connect(): Database.Database {
    if (this.database) {
      return this.database
    }

    try {
      if (this.options.memory) {
        this.database = new Database(':memory:')
      } else {
        // Ensure data directory exists
        const dbDir = join(process.cwd(), 'data')
        if (!existsSync(dbDir)) {
          mkdirSync(dbDir, { recursive: true })
        }

        const dbPath = this.options.path
        if (!dbPath) {
          throw new Error('Database path is required')
        }

        this.database = new Database(dbPath, {
          readonly: this.options.readonly,
          verbose: this.options.verbose
            ? (): void => {
                /* silent */
              }
            : undefined,
        })
      }

      // Configure database settings
      this.configureSQLite()

      // Run migrations
      this.runMigrations()

      return this.database
    } catch {
      throw new Error('Failed to connect to database')
    }
  }

  private configureSQLite(): void {
    if (!this.database) {
      return
    }

    // Enable foreign key constraints
    this.database.pragma('foreign_keys = ON')

    // Set journal mode for better concurrency
    this.database.pragma('journal_mode = WAL')

    // Set synchronous mode for better performance
    this.database.pragma('synchronous = NORMAL')

    // Set cache size (in pages)
    this.database.pragma('cache_size = 10000')

    // Set temp store to memory
    this.database.pragma('temp_store = memory')
  }

  private runMigrations(): void {
    if (!this.database) {
      return
    }

    // Create migrations table
    this.database.exec(`
			CREATE TABLE IF NOT EXISTS migrations (
				id INTEGER PRIMARY KEY AUTOINCREMENT,
				version TEXT NOT NULL UNIQUE,
				applied_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
			)
		`)

    const migrations = this.getMigrations()

    for (const migration of migrations) {
      const applied = this.database
        .prepare('SELECT version FROM migrations WHERE version = ?')
        .get(migration.version)

      if (!applied) {
        try {
          const migrationTransaction = this.database.transaction(() => {
            if (!this.database) {
              throw new Error('Database connection lost')
            }
            this.database.exec(migration.sql)
            this.database
              .prepare('INSERT INTO migrations (version) VALUES (?)')
              .run(migration.version)
          })

          migrationTransaction()
        } catch {
          throw new Error(`Migration ${migration.version} failed`)
        }
      }
    }
  }

  private getMigrations(): Array<{
    version: string
    description: string
    sql: string
  }> {
    return [
      {
        version: '001_initial_schema',
        description: 'Create initial tables (albums, photos, photo_albums)',
        sql: `
					-- Albums table
					CREATE TABLE albums (
						id INTEGER PRIMARY KEY AUTOINCREMENT,
						name TEXT NOT NULL UNIQUE,
						description TEXT,
						created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
						sort_order INTEGER NOT NULL,
						cover_photo_id INTEGER,
						FOREIGN KEY (cover_photo_id) REFERENCES photos(id)
					);

					-- Photos table
					CREATE TABLE photos (
						id INTEGER PRIMARY KEY AUTOINCREMENT,
						file_path TEXT NOT NULL UNIQUE,
						filename TEXT NOT NULL,
						created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
						file_size INTEGER NOT NULL,
						thumbnail_path TEXT,
						width INTEGER,
						height INTEGER,
						taken_at DATETIME,
						camera_make TEXT,
						camera_model TEXT
					);

					-- Photo-Album association table
					CREATE TABLE photo_albums (
						id INTEGER PRIMARY KEY AUTOINCREMENT,
						photo_id INTEGER NOT NULL,
						album_id INTEGER NOT NULL,
						added_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
						position INTEGER NOT NULL DEFAULT 0,
						UNIQUE(photo_id, album_id),
						FOREIGN KEY (photo_id) REFERENCES photos(id) ON DELETE CASCADE,
						FOREIGN KEY (album_id) REFERENCES albums(id) ON DELETE CASCADE
					);
				`,
      },
      {
        version: '002_indexes',
        description: 'Create performance indexes',
        sql: `
					-- Indexes for performance
					CREATE INDEX idx_albums_sort_order ON albums(sort_order);
					CREATE INDEX idx_albums_created_at ON albums(created_at);
					CREATE INDEX idx_photos_filename ON photos(filename);
					CREATE INDEX idx_photos_taken_at ON photos(taken_at);
					CREATE INDEX idx_photo_albums_album_id ON photo_albums(album_id);
					CREATE INDEX idx_photo_albums_photo_id ON photo_albums(photo_id);
					CREATE INDEX idx_photo_albums_position ON photo_albums(album_id, position);
				`,
      },
      {
        version: '003_default_album',
        description: 'Insert default "Unsorted" album',
        sql: `
					INSERT INTO albums (id, name, description, sort_order)
					VALUES (1, 'Unsorted', 'Default album for unorganized photos', 1000)
					ON CONFLICT(id) DO NOTHING;
				`,
      },
    ]
  }

  getDatabase(): Database.Database {
    if (!this.database) {
      throw new Error('Database not connected. Call connect() first.')
    }
    return this.database
  }

  close(): void {
    if (this.database) {
      this.database.close()
      this.database = null
    }
  }

  isConnected(): boolean {
    return this.database?.open ?? false
  }

  /**
   * Execute raw SQL (for debugging/testing)
   */
  exec(sql: string): void {
    if (!this.database) {
      throw new Error('Database not connected')
    }
    this.database.exec(sql)
  }

  /**
   * Get database statistics
   */
  getStats(): {
    albums: number
    photos: number
    associations: number
  } {
    if (!this.database) {
      throw new Error('Database not connected')
    }

    const albumCount = this.database.prepare('SELECT COUNT(*) as count FROM albums').get() as {
      count: number
    }
    const photoCount = this.database.prepare('SELECT COUNT(*) as count FROM photos').get() as {
      count: number
    }
    const associationCount = this.database
      .prepare('SELECT COUNT(*) as count FROM photo_albums')
      .get() as { count: number }

    return {
      albums: albumCount.count,
      photos: photoCount.count,
      associations: associationCount.count,
    }
  }

  /**
   * Backup database to file
   */
  backup(path: string): void {
    if (!this.database) {
      throw new Error('Database not connected')
    }
    this.database.backup(path)
  }

  /**
   * Vacuum database (cleanup and optimize)
   */
  vacuum(): void {
    if (!this.database) {
      throw new Error('Database not connected')
    }
    this.database.exec('VACUUM')
  }

  /**
   * Reset database instance (for testing)
   */
  static reset(): void {
    if (DatabaseConnection.instance) {
      DatabaseConnection.instance.close()
      DatabaseConnection.instance = null
    }
  }
}

// Export singleton instance
export const db = DatabaseConnection.getInstance()

// Export connection function for convenience
export function getDatabase(options?: DatabaseOptions): Database.Database {
  if (options && (options.path || options.memory || options.readonly || options.verbose)) {
    const connection = new DatabaseConnection(options)
    return connection.connect()
  }
  return db.connect()
}

// Export for testing
export { DatabaseConnection }

// Type for prepared statements
export type PreparedStatement<T extends Record<string, unknown> = Record<string, unknown>> =
  Database.Statement<T>

// Helper for creating transactions
export function transaction<T>(database: Database.Database, fn: () => T): T {
  return database.transaction(fn)()
}

// Helper for safe database operations
export function withDatabase<T>(
  operation: (database: Database.Database) => T,
  options?: DatabaseOptions,
): T {
  const databaseInstance = getDatabase(options)
  return operation(databaseInstance)
}
