// Edit the interface text in src/data/copy.yaml. The build validates both translations.
import copy from '../data/copy.yaml?raw';
import { readCopy } from '../data/catalog';
import type { Locale } from './routes';

const dictionary = readCopy(copy);

export type UiKey = keyof typeof dictionary;
export type Ui = Readonly<Record<UiKey, string>>;

export const getUi = (locale: Locale) =>
  Object.fromEntries(Object.entries(dictionary).map(([key, text]) => [key, text[locale]])) as Ui;
