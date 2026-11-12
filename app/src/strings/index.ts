import { en } from './en';

/** A key of the string table. Another language is a table typed `Record<StringKey, string>`. */
export type StringKey = keyof typeof en;

/** The interface text for a key. The one place a language will be chosen. */
export function t(key: StringKey): string {
  return en[key];
}
