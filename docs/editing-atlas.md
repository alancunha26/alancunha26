# Editing Atlas

Run `pnpm dev` and open the local address it prints. Edit the YAML in `src/data` and check both languages.

| File | What you can change |
| --- | --- |
| [profile.yaml](../src/data/profile.yaml) | Display name, full name on the résumé, job title, location, introduction, public contact details and skills |
| [copy.yaml](../src/data/copy.yaml) | Headings, buttons, map labels, hints and accessibility text |
| [projects.yaml](../src/data/projects.yaml) | Project names, summaries, longer descriptions, tools and links |
| [career.yaml](../src/data/career.yaml) | Employers, roles, dates and highlights |

Keep the `en` and `pt-BR` values together. A product name can be a single string when both languages use the same name. Quote text that contains a colon followed by a space or a space followed by a hash sign. Keep private details and photos out of this public repository.

The order in each list sets the order on the website and résumé. Keep `id` and `model` unchanged when editing or moving an entry. An ID sets the link, such as `#sloparty` or `#job-organizze`. The model selects that entry's artwork. The build rejects unknown models and duplicate assignments.

## A promotion at an existing employer

Add the new role at the top of the employer's `roles` list and set the old role's `end` date. Use a year, a year and month, or `present` for an ongoing role. For example, the new list item can look like this.

```yaml
    - title:
        en: Engineering Lead
        pt-BR: Líder de Engenharia
      start: 2026-04
      end: present
      highlights:
        - en: Led the mobile team.
          pt-BR: Liderei a equipe mobile.
```

The planet shows the newest title. The flight log and résumé show all roles. If a company name is too long for the planet, add `shortName` next to `company`. The résumé keeps the full name. Set `website` to the employer's HTTPS address to link that name in both languages and PDFs.

## A new employer or project

Create the custom model and its YAML entry together. Give the next agent the public details, the translations and a visual idea specific to the work.

* **Employer.** Build a new landmark in `src/scene/places.ts` and register it in `landmarks`. Add its matching key in `planets` in [models.ts](../src/data/models.ts). Choose a stable seed, colors, decorations, rings and moon count. The worker builds the planet in YAML order. The rocket handles the flight.
* **Project.** Pick a location in `src/scene/globe.ts`. Draw the scene in `places.ts` and place it in `city.ts`. Define its shot in `journey.ts` and register the shot, action, badge, colors and optional cat in `scenes` in [models.ts](../src/data/models.ts). Wire a new action through `Arcade.astro`, `run.ts` and `planet.ts` and add its label to both languages. Render the map thumbnail with `pnpm pictures`.
* Add the YAML entry with a unique lowercase slug and the matching model key. The selector shows up to three cartridges or five planets. Longer lists get an index and a moving selection window.

## Before publishing

1. Run `pnpm pictures` if the scene, preview or banner changed. Check the GitHub profile links in `README.md` separately.
2. Run `pnpm pdf` if anything on the résumé changed. This updates both PDFs in `public`.
3. Run `pnpm build && pnpm check && pnpm check:motion`. Check the map, both languages and the flight in both directions.
4. Run `pnpm check:catalog` after changing the lists or navigation. It builds temporary sites with 1, 5, 10 and 20 entries. Only the test copies reuse artwork.
