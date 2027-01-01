import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { expect, it } from 'vitest';

it('reports the climb and all three moving times for the sample GPX', () => {
  const output = execFileSync(process.execPath, ['examples/gpx-times.mjs', 'examples/sample.gpx'], {
    cwd: fileURLToPath(new URL('..', import.meta.url)),
    encoding: 'utf8'
  });
  expect(output).toContain('Distance: 445 m');
  expect(output).toContain('Ascent: 30 m');
  expect(output).toMatch(/Steepest incline: \d+\.\d%/);
  expect(output).toMatch(/Ride at 180 W: [1-9]\d* s/);
  expect(output).toMatch(/Hike: [1-9]\d* s/);
  expect(output).toMatch(/Trail run: [1-9]\d* s/);
});
