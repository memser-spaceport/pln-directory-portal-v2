import { SAVED_TEXT } from '../constants';

interface Input {
  eventName: string;
  added: number;
  removed: number;
}

export function savedText(input: Input): string {
  const { eventName, added, removed } = input;
  if (added && removed) {
    return `Added ${people(added)} and removed ${people(removed)} on ${eventName}.`;
  }
  if (removed) {
    return `Removed ${people(removed)} from ${eventName}.`;
  }
  if (added) {
    return `Added ${people(added)} to ${eventName}.`;
  }
  return SAVED_TEXT;
}

function people(count: number) {
  return count === 1 ? '1 person' : `${count} people`;
}
