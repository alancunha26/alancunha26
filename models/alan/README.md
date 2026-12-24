# Alan Cunha

<img src="avatar.png" width="256" alt="Alan with blue eyes, dark glasses and golden curls, wearing a flight suit against a starry sky.">

Open [alan-cunha.blend](alan-cunha.blend) in Blender 4.5 LTS or later. The file includes the lights, materials and sky. Press F12 to render the square portrait.

- Choose **02 • Full figure** as the scene camera for a head-to-toe render.
- Turn off rendering for the **07 Sky** collection to get a transparent PNG.
- In **01 Alan**, rotate the head and arms to pose the figure. Move **Glasses** to adjust both frames together.
- Edit the curves in **03 Curls** to reshape the hair.

Use [alan-cunha.glb](alan-cunha.glb) to import the posed figure into another 3D scene. It includes the materials and omits the studio.

The Blender model adapts the [Three.js figure](../../src/scene/astronaut.ts) for close-ups. Blender edits stay separate from the [live character](../../src/scene/alan.ts).

## GitHub profile banner

Open [stargazers.blend](stargazers.blend) to edit the 12-second loop. The timeline markers locate the wave, the cats' reactions and the stretch. Blender renders the characters and landscape on a transparent background. The picture script adds the sky and lettering.

Run `pnpm pictures banner` with `uv`, Chromium and FFmpeg installed. The first run uses Blender's Python module to render 180 PNGs. It reuses the frames in `node_modules/.cache/stargazers` until the Blender file changes.
