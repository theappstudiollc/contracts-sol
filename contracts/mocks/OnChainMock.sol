// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {OnChain} from "../utils/OnChain.sol";

/// @title OnChain Mock
/// @notice Mock for unit testing OnChain
contract OnChainMock {
	/// @notice Returns the prefix needed for a base64-encoded on chain svg image
	function baseSvgImageURI() external pure returns (string memory) {
		return OnChain.baseSvgImageURI();
	}

	/// @notice Returns the prefix needed for a base64-encoded on chain nft metadata
	function baseURI() external pure returns (string memory) {
		return OnChain.baseURI();
	}

	/// @notice Returns the contents joined with a comma between them
	/// @param contents1 The first content to join
	/// @param contents2 The second content to join
	function commaSeparated(
		string calldata contents1,
		string calldata contents2
	) external pure returns (string memory) {
		return OnChain.commaSeparated(contents1, contents2);
	}

	/// @notice Returns the contents joined with commas between them
	/// @param contents1 The first content to join
	/// @param contents2 The second content to join
	/// @param contents3 The third content to join
	function commaSeparated(
		string calldata contents1,
		string calldata contents2,
		string calldata contents3
	) external pure returns (string memory) {
		return OnChain.commaSeparated(contents1, contents2, contents3);
	}

	/// @notice Returns the contents joined with commas between them
	/// @param contents1 The first content to join
	/// @param contents2 The second content to join
	/// @param contents3 The third content to join
	/// @param contents4 The fourth content to join
	function commaSeparated(
		string calldata contents1,
		string calldata contents2,
		string calldata contents3,
		string calldata contents4
	) external pure returns (string memory) {
		return OnChain.commaSeparated(contents1, contents2, contents3, contents4);
	}

	/// @notice Returns the contents joined with commas between them
	/// @param contents1 The first content to join
	/// @param contents2 The second content to join
	/// @param contents3 The third content to join
	/// @param contents4 The fourth content to join
	/// @param contents5 The fifth content to join
	function commaSeparated(
		string calldata contents1,
		string calldata contents2,
		string calldata contents3,
		string calldata contents4,
		string calldata contents5
	) external pure returns (string memory) {
		return OnChain.commaSeparated(contents1, contents2, contents3, contents4, contents5);
	}

	/// @notice Returns the contents joined with commas between them
	/// @param contents1 The first content to join
	/// @param contents2 The second content to join
	/// @param contents3 The third content to join
	/// @param contents4 The fourth content to join
	/// @param contents5 The fifth content to join
	/// @param contents6 The sixth content to join
	function commaSeparated(
		string calldata contents1,
		string calldata contents2,
		string calldata contents3,
		string calldata contents4,
		string calldata contents5,
		string calldata contents6
	) external pure returns (string memory) {
		return OnChain.commaSeparated(contents1, contents2, contents3, contents4, contents5, contents6);
	}

	/// @notice Returns the contents prefixed by a comma
	/// @param contents The contents with which to prefix
	function continuesWith(string calldata contents) external pure returns (string memory) {
		return OnChain.continuesWith(contents);
	}

	/// @notice Returns the contents wrapped in a json dictionary
	/// @param contents The contents with which to wrap
	function dictionary(string calldata contents) external pure returns (string memory) {
		return OnChain.dictionary(contents);
	}

	/// @notice Returns an unwrapped key/value pair where the value is an array
	/// @param key The name of the key used in the pair
	/// @param value The value of pair, as an array
	function keyValueArray(string calldata key, string calldata value) external pure returns (string memory) {
		return OnChain.keyValueArray(key, value);
	}

	/// @notice Returns an unwrapped key/value pair where the value is a string
	/// @param key The name of the key used in the pair
	/// @param value The value of pair, as a string
	function keyValueString(string calldata key, string calldata value) external pure returns (string memory) {
		return OnChain.keyValueString(key, value);
	}

	/// @notice Encodes an SVG as base64 and prefixes it with a URI scheme suitable for on-chain data
	/// @param svg The contents of the svg
	function svgImageURI(string calldata svg) external pure returns (string memory) {
		return OnChain.svgImageURI(svg);
	}

	/// @notice Encodes json as base64 and prefixes it with a URI scheme suitable for on-chain data
	/// @param metadata The contents of the metadata
	function tokenURI(string calldata metadata) external pure returns (string memory) {
		return OnChain.tokenURI(metadata);
	}

	/// @notice Returns the json dictionary of a single trait attribute for an ERC-721 or ERC-1155 NFT
	/// @param name The name of the trait
	/// @param value The value of the trait
	function traitAttribute(string calldata name, string calldata value) external pure returns (string memory) {
		return OnChain.traitAttribute(name, value);
	}
}
