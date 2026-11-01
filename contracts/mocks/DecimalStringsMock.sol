// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {DecimalStrings} from "../utils/DecimalStrings.sol";

/// @title DecimalStrings Mock
/// @notice Mock for unit testing DecimalStrings
contract DecimalStringsMock {
	/// @notice Converts a `uint256` to its ASCII `string` decimal representation with decimal places.
	/// @param value The `uint256` value to convert
	/// @param decimals The number of decimal places
	/// @param isNegative Whether the value is negative
	function toDecimalString(uint256 value, uint256 decimals, bool isNegative) external pure returns (string memory) {
		return string(DecimalStrings.toDecimalString(value, decimals, isNegative));
	}
}
