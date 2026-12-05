# zarrscrape demo · AGU26

Banner Summit snow depth in 3D, streamed from a tiled Zarr store. Interactive page for the AGU 2026 poster *Toward Scalable SWE Retrieval via Machine Learning: Snow Depth
Estimation From Airborne InSAR* (Anant Gahlaut, Ibrahim Alabi, Hans-Peter Marshall · Boise State University · CryoGARS).

**Live page:** https://anantgahlaut.github.io/snow-depth-agu2026/

## What it shows

Banner Summit, Idaho, at 30 m, for two LiDAR flights (18 Feb 2020 and 15 Mar 2021):

- **LiDAR snow depth**: what every model is scored against
- **Forest: terrain only**: random forest from terrain + canopy
- **Forest + SNOTEL station**: learns depth ÷ the station's depth that day, then × the station's depth
- **Forest + 3 in-situ points**: a forest learns each cell's depth relative to its site; 3 points (one per elevation
  band) set the site's level and elevation trend. The map shows one typical draw of 3 points.

Every forest was trained on the 6 other SnowEx sites and never saw Banner Summit (leave one site out). Each model is
also shown as prediction minus LiDAR.

## How it works

Plain HTML + WebGL2, no build step. The maps are a tiled Zarr store (`banner_summit.zarr`, int16, 256 x 256 zlib
chunks) fetched on demand. After the first visit the page and all tiles are kept for offline use (service worker).
Needs a browser with WebGL2 and DecompressionStream (Safari / iPadOS 16.4+, Chrome, Firefox, Edge).

Data: NASA SnowEx airborne LiDAR; SNOTEL (USDA NRCS); 3DEP elevation (USGS).
