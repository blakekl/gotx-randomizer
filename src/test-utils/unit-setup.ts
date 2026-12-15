import '@testing-library/jest-dom';
import { vi } from 'vitest';

// Mock localStorage for unit tests
const localStorageMock = {
  getItem: vi.fn(),
  setItem: vi.fn(),
  removeItem: vi.fn(),
  clear: vi.fn(),
};
Object.defineProperty(window, 'localStorage', {
  value: localStorageMock,
});

// Export the localStorage mock for tests to use
export { localStorageMock };
