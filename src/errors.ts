// Expected errors. Their messages are shown to the user as is.

export class AppError extends Error {
  constructor(message: string, options?: ErrorOptions) {
    super(message, options);
    this.name = this.constructor.name;
  }
}

export class ValidationError extends AppError {}

export class UsageError extends AppError {}

// The data file could not be read or written.
export class StorageError extends AppError {}
