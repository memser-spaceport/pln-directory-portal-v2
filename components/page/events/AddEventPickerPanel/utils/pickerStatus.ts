import { LOAD_ERROR_TEXT, LOADING_TEXT, NO_MATCH_TEXT } from '../constants';

interface Input {
  isLoading: boolean;
  isError: boolean;
  addableCount: number;
  rowCount: number;
  allAddedText: string;
}

export function pickerStatus(input: Input): string | null {
  const { isLoading, isError, addableCount, rowCount, allAddedText } = input;
  if (isLoading) {
    return LOADING_TEXT;
  }
  if (isError) {
    return LOAD_ERROR_TEXT;
  }
  if (addableCount === 0) {
    return allAddedText;
  }
  return rowCount === 0 ? NO_MATCH_TEXT : null;
}
