import { describe, expect, it } from 'vitest';
import { getApiError } from './api.js';

describe('getApiError group id messaging', () => {
  it('maps malformed group ID validation errors to a friendly message', () => {
    const result = getApiError({
      response: {
        status: 400,
        data: {
          error: 'Validation failed',
          details: [{ field: 'id', message: 'Group id must be a valid MongoDB id' }],
        },
      },
    });

    expect(result.message).toBe("That doesn't look like a SplitMate group link or ID.");
    expect(result.details).toHaveLength(1);
  });

  it('preserves Group not found for well-formed IDs that do not exist', () => {
    const result = getApiError({
      response: { status: 404, data: { error: 'Group not found' } },
    });

    expect(result.message).toBe('Group not found');
  });
});
