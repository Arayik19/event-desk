import type {ComposeState} from './types';

export const EMPTY_STATE: ComposeState = {values: {body: '', subject: '', senderName: ''}};

export const FIELD_HELP = {
  body: 'Write between 20 and 2,000 characters.',
  subject: 'Add a subject of up to 120 characters.',
  senderName: 'Add a name of up to 80 characters.',
};
