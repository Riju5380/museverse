# MUSEVERSE: a museum you walk through as you scroll

A static website for MUSEVERSE, an AI-powered virtual exploration platform. Scrolling opens the museum doors, walks you down a 3D hall of destinations, and then takes you through seven rooms that present the project.

Plain HTML, CSS and JavaScript. No build step and no dependencies.

## Files

```
index.html            page content
css/style.css         all styles (light gallery theme)
js/main.js            doors, 3D hall, room lighting, floor plan, audio guide
assets/favicon.svg
assets/exhibits/*.svg the eight paintings hung in the hall
.nojekyll             tells GitHub Pages to serve the files as they are
```

## Deploy on GitHub Pages

1. Create a new repository on GitHub, for example `museverse`.
2. Upload everything in this folder to the root of the repository (drag the files into "Add file > Upload files", or push with git).
3. Open **Settings > Pages**. Under "Build and deployment", choose **Deploy from a branch**, pick `main` and `/ (root)`, and save.
4. After a minute the site is live at `https://<your-username>.github.io/museverse/`.

With git:

```bash
cd museverse
git init
git add .
git commit -m "MUSEVERSE website"
git branch -M main
git remote add origin https://github.com/<your-username>/museverse.git
git push -u origin main
```

## Run it locally

Open `index.html` in a browser, or serve the folder:

```bash
python3 -m http.server 8000
# then visit http://localhost:8000
```

## How it works

- **Entrance and hall**: one tall section with a sticky viewport. The first part of the scroll opens the doors and walks you through the doorway. The rest moves a CSS 3D corridor towards you, so each painting passes by on the walls. The caption at the bottom names the painting you are looking at.
- **Rooms**: gallery lights come on as you reach each room. The floor plan in the bottom-left corner shows where you are.
- **Audio guide**: uses the browser's built-in speech. Press "Listen" in any room, or switch on "Audio guide" in the header to have each gallery and room described as you arrive.
- **Reduced motion**: if the visitor's device asks for reduced motion, the 3D walk is replaced by a simple grid of the paintings.

## Editing

- Text for each room lives in `index.html`. The spoken version is in each room's `data-guide` attribute.
- Hall paintings are listed in the `<ol id="exhibits">` block. Add an SVG to `assets/exhibits/` and a matching `<li data-art="name">` to hang another one.
- Colours are CSS variables at the top of `css/style.css`.
# museverse
