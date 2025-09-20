import { Command } from 'commander'
import { runSpeedTest } from './index'
import { toCSV, toJSON, toPrettyTable } from './output'

export async function run(argv: string[] = process.argv) {
  const program = new Command()
    .name('speedx')
    .description('Internet speed test CLI using LibreSpeed servers (macOS)')
    .version('0.1.0')
    .option('--json', 'Output JSON to stdout')
    .option('--csv', 'Output CSV to stdout')
    .option('--quiet', 'Quiet mode (minimal output, exit code indicates status)')
    .option('--mib', 'Use MiB/s instead of Mbps', false)
    .option('--regions <list>', 'Comma-separated regions: americas,europe,apac', 'americas,europe,apac')
    .option('--per-region <n>', 'Servers per region to test (1-3)', (v) => Number(v), 2)
    .option('--concurrency <n>', 'Parallel servers to test (1-3)', (v) => Number(v), 1)
    .option('--timeout-ms <n>', 'Per-server total timeout (ms)', (v) => Number(v), 30000)
    .option('--no-history', 'Do not write to history')
    .action(async (opts) => {
      const regions = String(opts.regions)
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean)
        .filter((s) => ['americas', 'europe', 'apac'].includes(s)) as any
      const result = await runSpeedTest({
        regions: regions.length ? regions : ['americas', 'europe', 'apac'],
        perRegion: opts.perRegion,
        concurrency: opts.concurrency,
        timeoutMs: opts.timeoutMs,
        useMiB: !!opts.mib,
        writeHistory: opts.history,
      })

      const anyError = result.perServer.some((r) => !r.ok)
      const outputSelected = opts.json ? 'json' : opts.csv ? 'csv' : 'pretty'

      if (!opts.quiet && outputSelected === 'pretty') {
        console.log(toPrettyTable(result))
      } else if (outputSelected === 'json') {
        console.log(toJSON(result))
      } else if (outputSelected === 'csv') {
        console.log(toCSV(result))
      }

      process.exitCode = anyError ? 2 : 0
    })

  await program.parseAsync(argv)
}

const isCjsMain = typeof require !== 'undefined' && typeof module !== 'undefined' && (require as any).main === module
const isEsmMain = typeof import.meta !== 'undefined' && (import.meta as any).url === `file://${process.argv[1]}`
if (isCjsMain || isEsmMain) {
  run()
}
