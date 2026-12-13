import { realpath } from 'node:fs/promises';
import { isAbsolute, relative, resolve, sep } from 'node:path';
import { acquire, fictionalAdapter, replay } from '../research/modern-performance/acquire.mjs';
import { fictionalFixtureIds, fixtureRows } from '../research/modern-performance/fictional.mjs';
import { normalize } from '../research/modern-performance/normalize.mjs';

async function run([command, output, ...args]) {
  if (!['acquire', 'verify', 'replay'].includes(command) || !output) {
    throw new Error('Usage: node scripts/modern-performance.mjs acquire OUTPUT SOURCE SEASON CUTOFF | verify OUTPUT ID | replay OUTPUT ID [as-of]');
  }
  const root = resolve(output);
  const allowed = resolve('.tmp', 'modern-performance');
  const prefix = relative(allowed, root);
  if (!prefix || prefix === '..' || prefix.startsWith(`..${sep}`) || isAbsolute(prefix)) {
    throw new Error('Choose an output directory under .tmp/modern-performance/');
  }
  // Require a caller-created directory and reject symlink redirections.
  if (await realpath(root) !== root) throw new Error('Use a real, symlink-free output path');
  if (command === 'acquire') {
    if (args.length !== 3) throw new Error('Acquisition requires source, season and cutoff');
    const [source, season, cutoff] = args;
    const adapter = fictionalAdapter({ source, competition: 'premier-league', season, cutoff }, fixtureRows(season));
    const id = await acquire(root, adapter, {
      validate(receipt) {
        if (normalize(receipt, fictionalFixtureIds).report.missingFixtureIds.length) {
          throw new Error('Independent fixture inventory is incomplete');
        }
      },
    });
    return { id };
  }
  if (!args[0] || args.length > (command === 'verify' ? 1 : 2)) throw new Error('Invalid replay arguments');
  const receipt = await replay(root, args[0]);
  return command === 'verify' ? receipt.manifest : normalize(receipt, fictionalFixtureIds, args[1]);
}

try {
  process.stdout.write(`${JSON.stringify(await run(process.argv.slice(2)), null, 2)}\n`);
} catch (error) {
  process.stderr.write(`${error instanceof Error ? error.message : 'Acquisition failed'}\n`);
  process.exitCode = 1;
}
