# Joy Zhou · Portfolio

Joy’s Workbench covers enterprise AI products at Lenovo and Yitu, six interactive case studies, and a surfing experience.

**Website:** https://joyzhou123123.github.io/

- [English](https://joyzhou123123.github.io/?lang=en)
- [中文](https://joyzhou123123.github.io/?lang=zh)
- [한국어](https://joyzhou123123.github.io/?lang=ko)

## Pages

- `index.html` opens Joy’s Workbench. Use `#projects`, `#experience`, `#lenovo`, `#yitu`, `#about` or `#contact` to link to a section.
- `#case/hub`, `#case/tower`, `#case/software`, `#case/compute`, `#case/value`, and `#case/loop` open individual projects.
- `Joy-Zhou-CV.pdf` is the one-page Chinese CV linked from both the homepage and the printable CV.
- `current-work.html`: project responsibilities and approach
- `product-case.html`: ThinkCentre X Tower and Sensor Hub
- `ai-turbo-engine.html`: AI Turbo Engine product experience and onboarding
- `cv.html`: professional experience

The static website is published by GitHub Pages from the root of `main`. No build step or external font service is required. Local preview: `python3 -m http.server 4316`, then open `http://localhost:4316/`.

The portfolio supports EN/CN/KR, reduced motion, and a static fallback when WebGL is unavailable. The AI Turbo Engine interface preview preserves the original English design; its surrounding portfolio content is localized.

Font license files are included in `assets/fonts/`.


## Workbench assets

The homepage uses local CSS, JavaScript, images and videos in `assets/workbench/`. The order of the script tags in `index.html` matters. Home page translations are stored in Chinese, English and Korean order in the HTML and scripts. The existing standalone pages use `assets/i18n/`.

The two Sensor Hub films are silent web editions. The hand performance in the films was adapted from [Close Up Shot of a Hand by cottonbro studio](https://www.pexels.com/video/close-up-shot-of-a-hand-5876311/) under the [Pexels license](https://www.pexels.com/license/). The surfing sequences use local pose data and browser rendering.
