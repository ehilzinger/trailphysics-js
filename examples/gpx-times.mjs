// From the repository root: node examples/gpx-times.mjs examples/sample.gpx
import { readFileSync } from 'node:fs';
import {
  ascentFrom, cumulativeDistances, detailedSpeedKmh, footRouteSeconds, maxInclinePct
} from '../index.js';

const rider = { riderKg: 75, bikeKg: 18, watts: 180 };

// A small reader for ordinary GPX tracks and routes, not a general XML parser.
// Keep the two arrays in step: a missing elevation isn't a trip to sea level.
function readPoints(segment) {
  const number = text => text?.trim() ? Number(text) : NaN;
  const latlngs = [], elevations = [];
  const points = /<((?:[\w.-]+:)?(?:trkpt|rtept))\s+([^>]*?)(?:\/>|>([\s\S]*?)<\/\1\s*>)/g;
  for (const [, , attrs, body] of segment.matchAll(points)) {
    if (!body) continue;
    const lat = number(attrs.match(/(?:^|\s)lat\s*=\s*["']([^"']+)["']/)?.[1]);
    const lon = number(attrs.match(/(?:^|\s)lon\s*=\s*["']([^"']+)["']/)?.[1]);
    const ele = number(body.match(/<(?:[\w.-]+:)?ele\s*>([^<]+)</)?.[1]);
    if (!(Math.abs(lat) <= 90 && Math.abs(lon) <= 180 && Number.isFinite(ele))) continue;
    latlngs.push([lat, lon]);
    elevations.push(ele);
  }
  return { latlngs, elevations };
}

function report(route) {
  const { latlngs, elevations } = route;
  const metres = cumulativeDistances(latlngs).at(-1);
  if (!metres) return false;

  const incline = maxInclinePct(latlngs, elevations);
  const kmh = detailedSpeedKmh(rider, latlngs, elevations);
  const seconds = value => value == null ? 'n/a' : Math.round(value) + ' s';

  console.log('Distance: ' + Math.round(metres) + ' m');
  console.log('Ascent: ' + Math.round(ascentFrom(elevations)) + ' m');
  console.log('Steepest incline: ' + (incline == null ? 'n/a' : incline.toFixed(1) + '%'));
  console.log('Ride at ' + rider.watts + ' W: ' + seconds(kmh ? metres * 3.6 / kmh : null));
  console.log('Hike: ' + seconds(footRouteSeconds(route, 'hiking')));
  console.log('Trail run: ' + seconds(footRouteSeconds(route, 'trailrun')));
  return true;
}

function main(file) {
  if (!file) throw new Error('Usage: node examples/gpx-times.mjs my-route.gpx');
  const xml = readFileSync(file, 'utf8').replace(/<!--[\s\S]*?-->|<!\[CDATA\[[\s\S]*?\]\]>/g, '');
  // Report each segment separately so a recording gap adds no distance.
  let reported = false;
  for (const segment of xml.split(/<\/(?:[\w.-]+:)?(?:trkseg|rte)\s*>/)) {
    if (report(readPoints(segment))) reported = true;
  }
  if (!reported) {
    throw new Error('Need two distinct track or route points with elevations in one segment.');
  }
}

try {
  main(process.argv[2]);
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
