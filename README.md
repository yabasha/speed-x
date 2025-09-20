# @yabasha/speed-x

[![CI](https://github.com/yabasha/speed-x/actions/workflows/ci.yml/badge.svg)](https://github.com/yabasha/speed-x/actions/workflows/ci.yml)
[![npm version](https://img.shields.io/npm/v/%40yabasha%2Fspeed-x.svg)](https://www.npmjs.com/package/@yabasha/speed-x)

A fast, pure-Node internet speed test CLI for macOS using public LibreSpeed servers.

- Auto-selects 1–3 servers per region (Americas, Europe, APAC) by geo proximity
- Measures latency (ms), jitter (ms), download (Mbps), upload (Mbps)
- Output: pretty table by default, with --json and --csv modes, and --quiet for CI
- Writes history to `~/.speed-x/history.json`
- TypeScript + tsup + commander; CI and automated releases via GitHub Actions + Changesets

## Install

```bash
npm i -g @yabasha/speed-x
```

## Usage

```bash
# Default pretty output
speedx

# JSON output for automation
speedx --json

# CSV output
speedx --csv > result.csv

# Use MiB/s units instead of Mbps
speedx --mib

# Control regions and servers per region
speedx --regions americas,europe,apac --per-region 2

# Limit concurrency and total per-server timeout
speedx --concurrency 1 --timeout-ms 30000
```

## Options

- --json: print JSON to stdout
- --csv: print CSV to stdout
- --quiet: minimal output (exit code indicates success/failure; combine with --json for data)
- --mib: show MiB/s instead of Mbps
- --regions <list>: comma-separated (americas,europe,apac)
- --per-region <n>: servers per region to test (default: 2; 1–3)
- --concurrency <n>: number of servers to test in parallel (default: 1)
- --timeout-ms <n>: per-server total timeout budget (default: 30000)
- --no-history: do not write to history

## Notes

- Uses public LibreSpeed servers and geo-IP lookup to select nearest servers per region.
- History: `~/.speed-x/history.json` (rotated by simple append; you can clear it anytime).
- macOS target; pure Node (Node >= 18.18).

## Development

```bash
npm i
npm run build
node dist/cli.cjs --help
```

See CONTRIBUTING.md for detailed contribution guidelines.

## License

MIT
