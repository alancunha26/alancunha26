# /// script
# requires-python = "==3.11.*"
# dependencies = ["bpy==4.5.18", "numpy==1.26.4"]
# ///

import sys
from pathlib import Path

import bpy

model, output = sys.argv[1:]
bpy.ops.wm.open_mainfile(filepath=model)
scene = bpy.context.scene
scene.render.filepath = str(Path(output) / "###")
scene.render.use_overwrite = False
bpy.ops.render.render(animation=True)
