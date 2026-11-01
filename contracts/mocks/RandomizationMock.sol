// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {Randomization} from "../utils/Randomization.sol";

/// @title Randomization Mock
/// @notice Mock for unit testing Randomization
contract RandomizationMock {
	/// @dev Trailing `_` allows us to pass Slither tests, while also communicating that this value is not public
	uint256 internal seed_;

	/// @notice Constructs a new instance of the Randomization Mock
	/// @param seed An initial seed
	constructor(uint256 seed) {
		seed_ = seed;
	}

	/// @notice Returns a value based on the spread of a random uint8 seed and provided percentages
	/// @param random A uint8 random value
	/// @param percentages An array of percentages
	function randomIndex(uint8 random, uint8[] calldata percentages) external pure returns (uint256) {
		return Randomization.randomIndex(random, percentages);
	}

	/// @notice Returns a random seed suitable for ERC-721 attribute generation when an Oracle such as ChainLink VRF is not available to a contract
	/// @param initialSeed A uint256 that seeds the randomization function
	function randomSeed(uint256 initialSeed) external view returns (uint256) {
		return Randomization.randomSeed(initialSeed);
	}

	/// @notice Modifies state so that we can estimate the cost of the `randomSeed()` function
	function randomSeedCost() external {
		seed_ = Randomization.randomSeed(seed_);
	}
}
