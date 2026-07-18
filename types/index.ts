export * from './database.types';

// Legacy compatibility (if any)
export interface User {
  id: string;
  role: 'student' | 'provider';
  name: string;
}
