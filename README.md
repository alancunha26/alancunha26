<a href="https://alancunha.com"><picture><source media="(max-width: 900px)" srcset="readme/portrait.webp"><source media="(prefers-reduced-motion: reduce)" srcset="readme/stargazers.webp"><img src="readme/banner.webp" width="100%" alt="Alan Cunha, senior software engineer in Santa Catarina, Brazil. Alan sits with his four cats on a tiny planet under shooting stars."></picture></a>

<p align="center">
  <a href="https://alancunha.com/resume">Resume</a> ·
  <a href="https://alancunha.com/pt-br/resume" lang="pt-BR">Currículo</a> ·
  <a href="https://www.linkedin.com/in/alancunha26/">LinkedIn</a> ·
  <a href="mailto:alan@alancunha.com">Mail</a>
</p>

I build real-time APIs with Elixir and Phoenix at FullStack Labs. I've worked on web and mobile apps since 2018.

I made my four cats [a tiny planet in Three.js](https://alancunha.com). Pick a cartridge to open a project, or tap a cat to see how it works.

<p align="center">
  <a href="https://sloparty.com"><img src="readme/sloparty.webp" width="32%" alt="Play Sloparty, my multiplayer party games"></a>
  <a href="https://github.com/alancunha26/Dotfiles"><img src="readme/dotfiles.webp" width="32%" alt="Browse my Arch Linux dotfiles"></a>
  <a href="https://github.com/alancunha26/dndb-importer"><img src="readme/importers.webp" width="32%" alt="Open the D&amp;D Beyond to Markdown importer on GitHub"></a>
</p>

<details>
<summary><picture><img src="public/cat-calico.png" width="26" alt="" align="absmiddle"></picture> <strong>Sloparty</strong> · Deploy mid-game?</summary>

I built [Sloparty](https://sloparty.com) so friends can play party games in a browser. When I deploy mid-round, the old server saves the room in Redis and gives each player a two-minute ticket. Their browsers reconnect to the new server over WebSockets and reclaim their seats.

</details>

<details>
<summary><picture><img src="public/cat-lilac.png" width="26" alt="" align="absmiddle"></picture> <strong>Dotfiles</strong> · Run setup twice?</summary>

My [Arch Linux installer](https://github.com/alancunha26/Dotfiles) skips migrations it already ran. It checks packages against pacman and symlinks my Hyprland and Neovim configs. I use `dots update --dry-run` to preview changes.

</details>

<details>
<summary><picture><img src="public/cat-lynx.png" width="26" alt="" align="absmiddle"></picture> <strong>D&amp;D notes</strong> · Link books?</summary>

I wanted to click a spell in a monster's stat block and jump to its description in another book. My [TypeScript importer](https://github.com/alancunha26/dndb-importer) writes Markdown files with Handlebars, then builds an index and rewrites links across books.

</details>

<details>
<summary><picture><img src="public/cat-seal.png" width="26" alt="" align="absmiddle"></picture> <strong>Bonus</strong> · How big is a cat?</summary>

<img src="readme/bonus.webp" width="100%" alt="A wireframe cat head and its four coats. A seal point, a calico, a lilac point and a winking lynx point.">

The head alone takes **9,600 triangles**. All four cats share [the same head mesh](scripts/cats/poses.ts). A [fragment shader](src/scene/cats.ts) paints the stripes, patches and darker fur around the nose.

[Pet all four cats](https://alancunha.com) to unlock a wallpaper. [Também em português](https://alancunha.com/pt-br).

</details>
