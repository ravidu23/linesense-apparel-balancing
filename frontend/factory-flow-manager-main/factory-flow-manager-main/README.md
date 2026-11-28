# Factory Flow Manager

Finally, build the "Admin & SMV Setup" tab for Industrial Engineers (IE) and Factory Admins to configure production parameters. Keep the exact same dark-slate enterprise design system and include three clean sections:

1. Style & SMV Configuration Card:

   - A form to add/edit a garment style: Style Code (e.g., #ST-402), Fabric Type dropdown (Cotton, Silk, Denim, Pique Knit), Total SMV (mins), and a "Trigger Style Changeover" button that resets the learning curve day counter to Day 1.

   - A table listing operations for the active style (Op #1 to #12) with their individual SMV targets and assigned machine types.

2. Worker Skill Matrix & Fatigue Tracker Table:

   - An interactive data table showing factory operators, their multi-skill ratings (1 to 5 stars) across different operations (Collar, Sleeve, Overlock, Buttonhole), current assigned line, and a "Daily Reallocation Fatigue Counter" (e.g., "1 / 2 Shifts Used" with a status pill showing "Available for GA" or "Max Moves Reached").

   - Allow editing skill ratings directly via dropdowns.

3. AI Engine & Hardware Settings (Compact Bottom Card):

   - Toggles for "Auto-Trigger Genetic Algorithm on >80% Bottleneck Risk", "Fairness Constraint (Max 2 Moves/Worker/Day)", and a simulated USB Barcode Scanner / Webcam WIP Counter status indicator.

This project was built with [Lovable](https://lovable.dev).

## Build with Lovable

Continue developing this project in the [Lovable editor](https://lovable.dev/projects/09928d75-80c3-4ca0-b71b-52b65412ef80).

- **Ship faster**: describe what you want to build and Lovable handles the code.
- **Stay in sync**: every change made in Lovable is committed straight to this repository.
- **Full ownership**: this code is yours. Push to `main` on GitHub and your changes sync back into Lovable, ready for your next prompt.

## Development

Prefer working locally? You need Node.js and npm — [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

```sh
git clone <this-repository-url>
cd <repository-name>
npm i
npm run dev
```
