# Waylight · 逐迹

[简体中文](README.md) · [English](README.en.md) · [日本語](README.ja.md)

Watch a year of rides uncover the map, street by street. The camera pulls back between cities and reveals the streets you already explored when you return.

**[Download Waylight.html](https://github.com/ZhouZhibin-NWPU/Waylight/raw/refs/heads/main/Waylight.html)** · [Watch the demo](https://github.com/ZhouZhibin-NWPU/Waylight/raw/refs/heads/main/demo.mp4) · [Try ten island stages](https://github.com/ZhouZhibin-NWPU/Waylight/raw/refs/heads/main/island.zip)

![Simulated rides around Hangzhou](map.jpg)

## Start with the demo

1. Open **Waylight.html** in desktop Edge or Chrome. No installation, server, sign-in or API key is required. If the link shows source code, choose **Code → Download ZIP** on GitHub, extract the ZIP and open **Waylight.html** at the top level. The development template `page.html` cannot run on its own.
2. The interface and exported labels are in Chinese. The steps below include the exact button names. Press Play to explore the simulated Hangzhou and Suzhou rides. Scrub the timeline, drag to pan or scroll to zoom. Space toggles playback. Arrow keys step between activities.
3. Drop **island.zip** onto the window to see ten simulated stages on one map. Reload to restore the original demo.

## Turn your Strava archive into a year in review

1. Request your account archive on the Strava website using [Strava’s export guide](https://support.strava.com/en-us/articles/15401919-how-do-i-export-my-strava-data). Drop the ZIP directly onto Waylight or choose **导入轨迹 → 选择文件** (Import → Choose files). You can also select multiple FIT, GPX, TCX or corresponding .gz files. Keep activities.csv with the archive for activity types, time and elevation gain. A CSV alone has no route geometry.
2. Click the date at the upper left. Select **一年总结** (calendar year), choose a year and set **运动类型** (sport) to **骑行** (cycling). Click **应用** (Apply). Use **全部运动** (all sports) if the files lack sport tags. Custom dates and the last 30, 90 or 365 days are available. Relative ranges end on the latest activity date.
3. Imports use an offline grid by default. For streets, click the layers icon on the right and choose **开启底图**. The interactive map shows one region at a time. Click the region below the date to switch.
4. Choose **导出视频** (Export video) and **全部区域 · 按时间跨城** (all regions in chronological order) or **仅当前区域** (current region only). Choose **横屏** (landscape) or **竖屏** (portrait), duration and format. Click **开始导出** and keep the tab in front until the silent video downloads. MP4 and WebM availability depends on the browser. Many rides or transfers may extend the estimated duration.
5. Choose **总结** (Summary) to save a PNG with **保存 PNG**. Totals cover the selected scope. The circular plot shows the primary region only. Orange marks the highest mileage month. Multi-year charts use 12 equal time intervals.

![Year in review with route diagram and monthly distance](recap.jpg)

## Exclude indoor rides

Click the date and expand **排除区域或活动**. Check a whole region or open **明细** to check individual activities. Click **应用** to exclude the checked records from the map, videos, posters and totals. This selection follows the listed activities across date and grouping changes. Uncheck them or click **全部恢复** to restore all. Reloading or importing a new set resets the selection. Original files stay intact.

## Keep a multi-day tour on one map

The default distance is 100 km. Grouping uses route centres, starting points and overall span, not city boundaries. Open **合并同城区域** and check two or more regions to merge them. Changing filters resets this selection. Exports hold the start for 1.1 seconds, show the first ride for at least 1.5 seconds and allow at least 0.65 seconds per subsequent ride. **自动合并连续长途** links consecutive rides starting within 96 hours of one another when the next start is within 25 km of the previous finish. If their combined geographic span exceeds twice the grouping distance, the camera fits the whole trip. Stages keep separate counts. Dotted camera transfers add no mileage.

For rest days, transfers or missing stages, open the date panel and expand **指定一段行程始终同图**. Enter the first and last trip dates to keep that interval together while other regions still transition. Alternatively set **区域合并距离** to 300 or 500 km, or use **全部同图** for one fixed map. Check the transition count before applying.

## Privacy and troubleshooting

- Files are parsed in browser memory. Import replaces the current set and reload clears it. Online maps expose your IP and requested map areas to OpenFreeMap, including transfer views. Review activity names and endpoints before sharing. **隐藏轨迹形状与地点** hides routes and places on PNG posters only. Videos still show location.
- Records without timestamps or usable GPS are skipped. Selected ZIP entries have a combined uncompressed limit of 650 MB. For larger archives, extract locally and import one year at a time.
- Mileage follows GPS segments. Explored area counts distinct 100 m cells within roughly 500 m of the route. Moving or timer time is preferred. Elapsed time may include stops. Elevation samples can provide estimated ascent. The end card flags missing coverage and estimates. Values can differ from Strava. Demo routes are synthetic and unsuitable for navigation.

## Development

With Node.js 24, run these commands from the repository root to build Waylight.html and test the metrics.

```sh
npm ci
npm run build
npm test
```

Optional browser tests require Python 3 and desktop Edge. Run `python fixture.py`, `python loop.py`, `node check.mjs` and `node loop-test.mjs` in order. Keep personal archives out of commits.

Original code is [MIT licensed](LICENSE). See [data and third-party notices](NOTICE.md). This project is independent of Strava.
