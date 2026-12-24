import { parse } from 'yaml';
import { z } from 'zod';
import { planets, scenes } from './models.ts';

const text = z.string().trim().min(1);
const localized = z.strictObject({ en: text, 'pt-BR': text });
const label = z.union([text, localized]);
const slug = text.regex(/^[a-z][a-z0-9]*(?:-[a-z0-9]+)*$/, 'Use a lowercase URL slug');
const date = z
  .union([z.number().int(), text])
  .transform(String)
  .pipe(z.string().regex(/^\d{4}(-(?:0[1-9]|1[0-2]))?$/, 'Use YYYY or YYYY-MM'));
// A year alone can mean any month in that year. Reject only a definite reversal.
const canPrecede = (a: string, b: string) => a <= (b.length === 4 ? b + '-12' : b);
const modelKey = <T extends object>(models: T) => z.enum(Object.keys(models) as (keyof T & string)[]);
const reserved = new Set(
  'home top projects experience contact controls atlas atlas-title pet notice reward score scene audio motion prev previous next pause arc name family cream gold trail cloud cloudbank glint meteor projects-index career-index'.split(
    ' ',
  ),
);
const project = z.strictObject({
  id: slug.refine(
    (id) => !reserved.has(id) && !/^(job|stop|company|log|manual|label)-/.test(id),
    'This ID is reserved for navigation',
  ),
  name: label,
  model: modelKey(scenes),
  summary: localized,
  detail: localized,
  stack: z.array(text).default([]),
  link: z.strictObject({ label: localized, href: z.url({ protocol: /^https?$/ }) }).optional(),
});

const role = z
  .strictObject({
    title: localized,
    start: date,
    end: z.union([date, z.literal('present')]),
    highlights: z.array(localized).default([]),
  })
  .refine((r) => r.end === 'present' || canPrecede(r.start, r.end), 'End date precedes start date');
const company = z.strictObject({
  id: slug,
  company: text,
  shortName: text.optional(),
  website: z.url({ protocol: /^https$/ }).optional(),
  about: localized,
  model: modelKey(planets),
  roles: z
    .array(role)
    .min(1)
    .refine(
      (roles) => roles.every(({ start }, i) => !i || canPrecede(start, roles[i - 1]!.start)),
      'List roles by start date, newest first',
    ),
});

function decode<T>(file: string, source: string, schema: z.ZodType<T>) {
  try {
    return schema.parse(parse(source));
  } catch (error) {
    const details = error instanceof z.ZodError ? z.prettifyError(error) : String(error);
    throw new Error(file + '\n' + details);
  }
}

function read<T extends { id: string; model: string }>(file: string, source: string, schema: z.ZodType<T>) {
  const rows = decode(file, source, z.array(schema).min(1));
  const seen = new Set<string>();
  const models = new Set<string>();
  for (const row of rows) {
    if (seen.has(row.id)) throw new Error(file + '\nDuplicate ID ' + row.id);
    if (models.has(row.model))
      throw new Error(file + '\n' + row.id + ' needs its own 3D model. ' + row.model + ' is already in use.');
    seen.add(row.id);
    models.add(row.model);
  }
  return rows;
}

const profile = z.strictObject({
  person: z.strictObject({
    name: text,
    fullName: text,
    title: localized,
    region: text,
    country: localized,
    intro: localized,
    email: z.email(),
    github: z.httpUrl(),
    linkedin: z.httpUrl(),
  }),
  skills: z.array(z.strictObject({ group: label, names: z.array(label).min(1) })),
});
const keys = z.enum([
  'home',
  'resume',
  'resumePdf',
  'resumeLinks',
  'about',
  'experience',
  'skills',
  'projects',
  'contact',
  'email',
  'languageName',
  'notFound',
  'notFoundText',
  'felis',
  'readResume',
  'emailMe',
  'career',
  'mission',
  'flight',
  'projectSelect',
  'chooseWorld',
  'more',
  'viewAll',
  'party',
  'palette',
  'roll',
  'rollResult',
  'previous',
  'next',
  'sound',
  'explore',
  'backToTop',
  'map',
  'mapTitle',
  'close',
  'pet',
  'myCats',
  'nextCat',
  'previousCat',
  'nextPortrait',
  'cats',
  'collect',
  'wallpaper',
  'unlocked',
  'observatory',
  'sceneDescription',
  'stop',
  'sayHi',
  'sayHiText',
  'siameseFact',
  'pause',
  'play',
  'goHome',
]);
export const readCopy = (source: string) => decode('copy.yaml', source, z.record(keys, localized));
export const readProfile = (source: string) => decode('profile.yaml', source, profile);
export const readProjects = (source: string) => read('projects.yaml', source, project);
export const readCareer = (source: string) => read('career.yaml', source, company);
export type RoleSource = z.infer<typeof role>;
