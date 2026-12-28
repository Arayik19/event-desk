import {it, expect, describe} from 'vitest';
import {newEventRequestSchema} from './event-request.js';

const valid = {
  senderName: 'Dana',
  subject: 'Team day',
  body: 'We are 30 people and need a room in June.',
};

describe('newEventRequestSchema', () => {
  it('trims surrounding spaces', () => {
    const parsed = newEventRequestSchema.parse({...valid, senderName: '  Dana  '});

    expect(parsed.senderName).toBe('Dana');
  });

  it.each([
    ['a blank name', {senderName: '   '}],
    ['a body that is too short', {body: 'Hi'}],
    ['a body over 2000 characters', {body: 'a'.repeat(2001)}],
    ['a NUL character', {subject: 'Team\0day'}],
  ])('rejects %s', (_case, change) => {
    expect(newEventRequestSchema.safeParse({...valid, ...change}).success).toBe(false);
  });
});
