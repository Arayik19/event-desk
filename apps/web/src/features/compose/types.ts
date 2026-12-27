import type {NewEventRequest} from '@event-desk/shared';

export type ComposeState = {
  values: NewEventRequest;
  errors?: Partial<Record<keyof NewEventRequest, string[]>>;
  failure?: string;
};
