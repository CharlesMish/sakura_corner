# Nocturne — Sakura Corner

A quiet, interactive street corner: a pink cherry tree, a warm neighborhood
shop, and a little weather passing through. Built with Three.js.

[**Open the scene →**](https://charlesmish.github.io/sakura_corner/)

![The current scene in rain: a pink cherry tree beside a warmly lit shop on a quiet street.](docs/images/rain.png)

## Spend a moment here

Start at **Corner**, the original view across the road. Drag sideways, use
the arrow buttons or press **←** and **→** to move. Tap the view name at
bottom left to jump to a favorite. **Home** brings you back to Corner.

- **Side lane** looks past the bicycle toward the little light down the street.
- **Blossoms** takes you up into the crown. Click or tap the flowers to release petals.
- **Shopfront** brings the painted sign and the indigo doorway curtain into view.
- **Window** looks onto the counter. In Rain or Snow, a ginger cat sleeps below
  the tea tins. In Clear or After rain, there's a pot and two cups.

Use the cloud at bottom right to choose **Rain**, **After rain**, **Clear**,
or **Snow**. After rain also offers a single optional firefly.

Snow is a light spring flurry, with the pink canopy still in bloom. Look
closely for the shop's painted lettering, a tucked-away bottle crate, a plant
behind an upstairs window, and small signs of roof repairs.

Depending on the weather, you may also spot a cat asleep behind the shop
glass, a bird searching the pavement, or a small flock crossing the distant sky.

### A change in weather

These earlier studies show the four weather palettes before the close-up details were added.

| After rain | Clear | Snow |
| :---: | :---: | :---: |
| [![The quiet street after rain.](docs/images/after-rain.png)](docs/images/after-rain.png) | [![The cherry tree and shop in warm daylight.](docs/images/clear.png)](docs/images/clear.png) | [![A sparse spring flurry around the pink cherry tree.](docs/images/snow.png)](docs/images/snow.png) |

## Run locally

Use Node.js 22.12 or newer, then:

```sh
git clone https://github.com/CharlesMish/sakura_corner.git
cd sakura_corner
npm ci
npm run dev
```

Open the local address printed in the terminal. The scene requires JavaScript
and a browser with WebGL support.

Weather choices are bookmarkable: `?weather=rain`, `?weather=wet`,
`?weather=clear`, or `?weather=snow`. Use `?weather=wet&firefly=1` for the
optional firefly. Switching weather briefly fades and restarts the scene.

To bookmark a view, use `?view=lane`, `?view=blossoms`, `?view=shop` or
`?view=window`. For example, `?weather=snow&view=window` opens on the cat.
Changing the view preserves the weather and the ongoing scene. Changing
weather keeps your view.

Reduced motion skips automatic camera travel and interface fades. It also hides
snowflakes, the firefly and distant flock and pauses the cat and ground bird.
Direct dragging, tree, petal and hearth animation remain available.

## Development

`npm run build` creates a production build; `npm run preview` serves it locally.
For a self-contained offline copy, `npm run build:standalone` writes
`dist/Sakura-Corner.html`. Open it directly in a WebGL-capable browser.
See the [development notes](docs/README.md) for checks and scene-review details.

## License

CharlesMish's original contributions to this project are available under the
[MIT License](LICENSE). Third-party dependencies retain their own licenses
and copyright notices, including Three.js under MIT.

The scene textures are produced by `scripts/bake-everyday-textures.py`. The
shop sign and delivery notice contain rendered phrases made with Windows
Yu Gothic Medium; no font file is bundled. The project license does not
license that font. Recreating the textures requires separately licensed
access to it; see [Microsoft's font usage guidance](https://learn.microsoft.com/en-us/typography/fonts/font-faq).
