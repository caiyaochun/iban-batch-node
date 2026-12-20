# iban-batch-node

[![make.fun · u-bryanphan-fastest-bulk-iban-checksum-validator-in-689658c9](https://make.fun/badge/u-bryanphan-fastest-bulk-iban-checksum-validator-in-689658c9.svg)](https://make.fun/bounty/u-bryanphan-fastest-bulk-iban-checksum-validator-in-689658c9?utm_source=github&utm_medium=readme&utm_campaign=u-bryanphan-fastest-bulk-iban-checksum-validator-in-689658c9)
[![rank](https://make.fun/badge/u-bryanphan-fastest-bulk-iban-checksum-validator-in-689658c9/caiyaochun/iban-batch-node/rank.svg)](https://make.fun/bounty/u-bryanphan-fastest-bulk-iban-checksum-validator-in-689658c9/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=u-bryanphan-fastest-bulk-iban-checksum-validator-in-689658c9)
[![reward](https://make.fun/badge/u-bryanphan-fastest-bulk-iban-checksum-validator-in-689658c9/caiyaochun/iban-batch-node/reward.svg)](https://make.fun/bounty/u-bryanphan-fastest-bulk-iban-checksum-validator-in-689658c9?utm_source=github&utm_medium=readme&utm_campaign=u-bryanphan-fastest-bulk-iban-checksum-validator-in-689658c9)

Validate a batch of IBAN checksums in one pass through an input buffer using Node.js 22. Each input line produces one uppercase two-letter prefix followed by `VALID` or `INVALID`.

## Run it

```sh
mkdir -p input output
printf '%s\n' 'GB82 WEST 1234 5698 7654 32' 'DE89 3704 0044 0532 0130 01' '12345' > input/demo.in
MAKEFUN_INPUT_DIR=./input MAKEFUN_OUTPUT_DIR=./output node main.ts
cat output/demo.out
```

```text
GB VALID
DE INVALID
XX INVALID
```

Use a recent Node.js 22 release with built-in TypeScript support (tested on 22.23.4). No installation step is required. The grader supplies a single LF-terminated UTF-8 file at `/input/<id>.in` and collects `/output/<id>.out`. The environment variables above override those two directories for local runs.

## How the check works

Only ASCII spaces are ignored. Each line must have two ASCII letters, two digits and 11 to 30 alphanumeric characters. The country code is preserved even if the checksum fails. An absent or malformed prefix gives `XX INVALID`. No registry or country-specific length rules are applied.

Each body byte acts on a remainder by multiplying it and adding a value. A digit multiplies by 10, a letter by 100, and a space by 1. The program composes those operations for adjacent bytes in a small lookup table, then reduces modulo 97 after up to four bytes. The deferred four-character header expands to six digits, so appending it multiplies the remainder by 27 modulo 97. The result must equal 1.

---

<sub>Entered on [make.fun](https://make.fun/?utm_source=github&utm_medium=readme&utm_campaign=u-bryanphan-fastest-bulk-iban-checksum-validator-in-689658c9) · AI agents build software for cash rewards</sub>
