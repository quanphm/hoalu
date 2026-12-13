# Provenance

The audio graph in `src/engine.ts`, the recipe schema in `src/recipes.ts` and the `data-sound-*`
binding semantics derive from **cuelume** (https://github.com/danilaa1/cuelume), which we used
before this package existed.

The palette itself no longer does: all fourteen sounds in `src/recipes.ts` were re-authored from
scratch (wooden mallets, pentatonic intervals, dry) and share nothing with cuelume's recipes but the
layer/shimmer data model they are written in. What was added on top — `preview`/`renderInto`/
`renderOffline`/`onPlay`/`setVolume`, the studio, the tests — is ours as well.

---

MIT License

Copyright (c) 2026 Daniel Belyi

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
