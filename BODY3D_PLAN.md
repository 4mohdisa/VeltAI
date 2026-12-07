# Lume 3D body: plan for the separate Claude Code session

Owner: Isa. Decided 8 Dec 2026. Builder: Claude Code on Isa's Claude subscription with model claude-fable-5-2 (never the API key).
This work is NOT part of the loop. The loop keeps running on loop/phase4 in the main folder and must not touch body figure code.

## What Isa wants
A 360 degree, rotatable 3D human body in the app, male and female, in every body shape, that looks like the user from what they tell us.
- Driven only by numbers and choices the user enters. NO photos, ever.
- Inputs: sex (male, female, prefer not to say), age, height, current weight, body type (skinny, skinny fat, average, overweight, muscular), face fullness (slim, average, full, puffy), optional waist, hip and chest measurements.
- Changes with progress: weigh-ins (Log weight on Goals plus Apple Health body mass, built by the loop in row 39) move the body from the start shape toward the goal.
- Every muscle group is its own region so it can be highlighted (groups may be merged where needed): chest, back, shoulders, biceps, triceps, forearms, core, glutes, quadriceps, hamstrings, calves. Use the MUSCLE_GROUPS names in src/components/gym/MuscleChart.tsx.
- Look (Isa, 8 Dec, replaces the clay idea): a holographic anatomical muscle diagram, like the reference Isa shared. Faceless smooth head, no skin, no hair, no clothes, smooth simplified chest and pelvis. Every muscle is its own shape with thin glowing electric blue outlines, translucent deep blue fill and a soft bloom glow. Shown inside a dark navy rounded card on the light app. Trained muscles in the heat map glow warm orange (Lume streak orange, #EC6330) on top of the blue. Reference sheets: assets/body3d/reference/MANIFEST.json (the hologram set; ignore any clay images).
- It is an illustration, never a medical or body composition claim. Label it that way.

## Ground rules
1. Work in a separate git worktree on branch body3d: ../LumeAI-body3d. Never touch the main LumeAI folder, the loop, or loop/phase4. Never push or merge. Commit at the end of every phase.
2. Local only. No hosted services, no secrets in the repo. Read the Expo SDK 56 docs (https://docs.expo.dev/versions/v56.0.0/) before any Expo API, as AGENTS.md says.
3. Licences: base meshes from MakeHuman or MPFB2 (assets are CC0, see https://static.makehumancommunity.org/about/license.html). Do NOT use SMPL or SMPL-X (not free for commercial apps). Do not vendor GPL or AGPL code into the app; only the exported meshes go into the app.
4. Do not create src/lib/body/progress.ts (the loop owns it in row 39). Put 3D mapping code in src/lib/body3d/. After both branches merge, wire bodyProgressInputs in.
5. End every phase with a report: DONE, CHECKED, BLOCKED, NEXT.

## Technical approach (suggested; improve it if you find better)
- Asset pipeline in tools/body3d/ (Blender Python, run headless: blender -b -P script.py). Install Blender with Homebrew (brew install --cask blender) and the MPFB extension if missing; ask Isa only if an install needs his password.
- From MPFB, make one male and one female base body in an A pose. Bake shape keys (morph targets) for: body fat, muscle, height or proportions, waist, hips, chest, face fullness (the faceless head gets rounder cheeks, softer jaw and fuller neck). Prefer sex as two meshes; prefer not to say uses a 50 percent blend of the two or a neutral MPFB setting.
- No clothing or skin. Muscle shapes are regions of one mesh; draw outlines along region borders (edge detection on the region attribute in the shader, or baked border lines) with a fresnel rim glow and additive bloom so it reads as a hologram. Keep it legible at small sizes.
- Muscle regions as a per vertex attribute (region id), assigned in Blender from the MakeHuman skeleton weights plus front or back normals (upper arm front is biceps, back is triceps; thigh front is quadriceps, back is hamstrings, and so on). A small custom material reads the attribute and per region highlight uniforms.
- Decimate to about 10k to 20k triangles per body, no textures (vertex colours or region colours only, which avoids texture loading problems in React Native), export GLB with morph targets. Keep each GLB under about 2 MB.
- Card: dark navy rounded card with a subtle radial glow behind the body, used wherever the body shows.
- Render with three.js through expo-gl (react-three-fiber native or expo-three; check what works on SDK 56). Load the GLB with expo-asset and GLTFLoader.parse from an ArrayBuffer. Pan to rotate 360 degrees, slow idle rotation that respects Reduce Motion, soft studio light, matte material.
- Mapping in src/lib/body3d/mapping.ts: inputs to morph weights. Estimate body fat from BMI, age and sex with a documented formula (for example Deurenberg), adjust by body type, clamp 0 to 1. Muscle from body type plus recent training volume. Face fullness from the choice. Height scales the model. Unit test every mapping, including missing inputs.
- Fallback: if GL fails or memory is low, show the existing 2D BodyFigure.

## Phases
- P0 Setup: worktree, npm install, read the Expo GL docs, install Blender and MPFB if needed.
- P1 Male body: pipeline makes male.glb with the shape keys; a dev screen under src/app/debug/body3d shows it rotating with sliders for every morph. CHECKPOINT 1: stop, take Simulator screenshots of the dev screen at 4 slider settings, compare with the reference sheets, and report to Isa. Wait for his go ahead.
- P2 Female and prefer not to say.
- P3 Muscle regions and the heat map material.
- P4 Inputs: add the face fullness question (slim, average, full, puffy) to the onboarding body type screen, save it in the profile (smallest backend change with a Go test and a migration), editable later in Settings. Mapping tests.
- P5 Screens: onboarding body type screen shows the user's own 3D body updating as they pick; Goals shows start, now and goal bodies (or a slider) from weigh-ins; Muscle focus shows the 3D heat map with the bars kept below. CHECKPOINT 2: Simulator screenshots of all three screens, report to Isa, wait.
- P6 Polish: performance (60 fps on an iPhone 12 class device, first render under 1 second), accessibility labels, Reduce Motion, tests, npm run verify green. Final report.
