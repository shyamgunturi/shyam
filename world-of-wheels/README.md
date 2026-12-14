# World of Wheels

**Live demo:** https://shyamgunturi.github.io/shyam/world-of-wheels/

One app for every car, motorbike and bicycle. You can spin a 3D car, take it apart, read any model's history year by year, make wallpapers, and talk to an AI co-pilot called AXL.

![Welcome page](docs/home.jpg)

## Features
- **3D showroom (Three.js / WebGL).** A glTF concept car you can rotate 360°, explode into named parts, X-ray, isolate and repaint in gloss, matte or chrome. The coupe, hatchback, SUV, EV, motorbike and bicycle are generated in code from lofted superellipse sections.
- **Model encyclopedia.** 119 brands. 3,166 model records come from open datasets, and each model page loads real photos live from Wikipedia and Wikimedia Commons, with the licence credited on every image.
- **AXL, the AI co-pilot.** It runs on Google Gemini with tool calling and acts inside the app: opening models, changing paint, exploding parts, searching the market. It listens and speaks through the Web Speech API.
- **Wallpapers.** Real photographs from Wikimedia Commons with free licences. With a Gemini key you also get AI images from your own prompt.
- **Market, Collect and Garage.** Listings, a finance calculator, an AI ad writer, scale models and saved favourites.

| 3D showroom | Models |
|---|---|
| ![Explore](docs/explore.jpg) | ![Models](docs/models.jpg) |

## World of Wheels 2090: the Chronoroad

**[Drive it](https://shyamgunturi.github.io/shyam/world-of-wheels/2090/)**: a road through time from 1992 to 2026. Every car model sold in the US stands beside the road as a trail of light for the years it was on sale, stacked by body type, so each wall's height is how many such models were on sale that year. Drive forward and watch SUVs grow from about 10% of models to over 40%. AXL comments on each year using only the numbers, and you can search for any model or tap a trail. Code in [`2090/`](2090/), tests in `tests/wheels2090.test.mjs`.

## Run it
There's no build step. Open `index.html` in Chrome or Edge, or use the live demo.
To switch on AXL and AI images, click the gear and paste your own Google AI Studio key. The key stays in your browser's local storage and is sent only to Google. Images need billing turned on in Google AI Studio.

## Credits and licences
- 3D model: "Car Concept" by Eric Chadwick, Darmstadt Graphics Group, from the Khronos glTF Sample Assets, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Logos removed.
- Data: "us-car-models-data" by Abhilash Reddy (CC BY 4.0) and "vehicle-make-model-data" by Arthur Kao (MIT).
- Photos: Wikimedia Commons contributors, each credited in the app under its own licence. Welcome photo: BMW M3 Competition by Alexander Migl, CC BY-SA 4.0, edited (darkened, lights added, plate blurred).
- This is a personal project and isn't affiliated with any vehicle brand. Brand names belong to their owners.

Built by [Shyam Gunturi](https://shyamgunturi.github.io/shyam/).
