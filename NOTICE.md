# Data and third-party notices

The [MIT license](LICENSE) covers the original Waylight code and documentation. Third-party materials retain their own licenses.

## Map data

[OpenFreeMap](https://openfreemap.org/) · [OpenMapTiles](https://openmaptiles.org/) · [© OpenStreetMap contributors](https://www.openstreetmap.org/copyright). The map database is provided under the [Open Database License 1.0](https://opendatacommons.org/licenses/odbl/1-0/). Keep attribution visible when sharing maps or videos.

`tiles.json` contains the original vector tiles encoded as Base64, keyed by x-y, from OpenFreeMap snapshot `20261227_080001_pt`. Decode a value with `Buffer.from(value, 'base64')` in Node.js to recover a PBF tile.

| Zoom | x | y | Area |
| --- | --- | --- | --- |
| 12 | 3413–3416 | 1685–1687 | Hangzhou |
| 12 | 3419–3421 | 1671–1673 | Suzhou |
| 8 | 212–214 | 104–105 | Regional overview |

The demo routes, times, and climbs are simulated. The bundled island archive is synthetic test data, unsuitable for navigation.

## Libraries and acknowledgements

The HTML bundle includes third-party license notices. See [package-lock.json](package-lock.json) for pinned versions. Runtime libraries include fflate, Papa Parse, fit-file-parser, @mapbox/vector-tile and pbf. Build and browser tests use esbuild and Playwright Core.

Inspired by the project descriptions of [running_page](https://github.com/yihong0618/running_page) and [run_route_show](https://github.com/yihong0618/run_route_show). Waylight is independent of Strava.
