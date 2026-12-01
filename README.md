# @theappstudio/solidity

Solidity libraries for supporting ERC-721 and ERC-1155 smart contracts. This is version 1.0.0.

## Install

Install the package with npm:

```
npm install @theappstudio/solidity
```

Or with Yarn:

```
yarn add @theappstudio/solidity
```

`@openzeppelin/contracts` `^5.6.1` is a peer dependency the consuming project installs.

Published sources declare `pragma solidity ^0.8.24`.

## Import

Import a library by name:

```solidity
import { SVG } from "@theappstudio/solidity/contracts/utils/SVG.sol";
```

## Package contents

The test mocks are not part of the package.

- `contracts/utils/DecimalStrings.sol` — Decimal string operations
- `contracts/utils/OnChain.sol` — OnChain metadata support library
- `contracts/utils/Randomization.sol` — Randomization library
- `contracts/utils/RandomizationErrors.sol` — When the percentages array sum up to more than 100
- `contracts/utils/SVG.sol` — SVG image library
- `contracts/utils/SVGErrors.sol` — When the ratio percentage provided to a function is > 100
- `contracts/utils/SubscribableService.sol` — Support contract for enabling subscriptions to services
- `contracts/interfaces/ISVGTypes.sol` — ISVG image library types interface
- `contracts/interfaces/ISubscribableService.sol` — Interface for defining a subscribable service

## Verify

`yarn verify` runs typecheck and lint together through `yarn lint`, then the format check, Slither, and the tests, in that order.

Slither 0.11.6 must be on the PATH. The product's `.devcontainer` provides it.

A Slither exception is either a detector named in `detectors_to_exclude` in `slither.config.json` or a `// slither-disable-next-line <detector>` comment directly above the line it covers, with its reason in a comment on the line above that. The `pragma` detector is excluded because OpenZeppelin's own sources declare `^0.8.20` and `^0.8.24`, and this library cannot align them.

## License

Released under the MIT license.
