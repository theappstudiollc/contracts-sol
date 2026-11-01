// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {ISVGTypes} from "../interfaces/ISVGTypes.sol";
import {SVG} from "../utils/SVG.sol";

/// @title Mock class for unit testing SVG.sol
/// @notice Mock class for unit testing SVG.sol
contract SVGMock {
	/// @notice Returns a named element based on the supplied attributes and contents
	/// @param name The name of the element
	/// @param attributes The attributes of the element, with a leading space
	/// @param contents The contents of the element
	function createElement(
		string calldata name,
		string calldata attributes,
		string calldata contents
	) external pure returns (string memory) {
		return SVG.createElement(name, attributes, contents);
	}

	/// @notice Returns the root SVG attributes based on the supplied width and height
	/// @param width The width of the SVG view box
	/// @param height The height of the SVG view box
	function svgAttributes(uint256 width, uint256 height) external pure returns (string memory) {
		return SVG.svgAttributes(width, height);
	}

	/// @notice Returns an RGB string suitable as an attribute for SVG elements based on the supplied Color and ColorType
	/// @dev includes necessary leading space for all types _except_ None
	/// @param attribute The `ISVGTypes.ColorAttribute` of the desired attribute
	/// @param value The converted color value
	function colorAttribute(
		ISVGTypes.ColorAttribute attribute,
		string calldata value
	) external pure returns (string memory) {
		return SVG.colorAttribute(attribute, value);
	}

	/// @notice Returns an RGB color attribute value
	/// @param color The `ISVGTypes.Color` of the color
	function colorAttributeRGBValue(ISVGTypes.Color calldata color) external pure returns (string memory) {
		return SVG.colorAttributeRGBValue(color);
	}

	/// @notice Returns a URL color attribute value
	/// @param url The url to the color
	function colorAttributeURLValue(string calldata url) external pure returns (string memory) {
		return SVG.colorAttributeURLValue(url);
	}

	/// @notice Returns a Color that is brightened by the provided percentage
	/// @param source The `ISVGTypes.Color` to brighten
	/// @param percentage The percentage of brightness to apply
	/// @param minimumBump A minimum increase for each channel to ensure dark Colors also brighten
	/// @return color the brightened `ISVGTypes.Color`
	function brightenColor(
		ISVGTypes.Color calldata source,
		uint8 percentage,
		uint8 minimumBump
	) external pure returns (ISVGTypes.Color memory color) {
		return SVG.brightenColor(source, percentage, minimumBump);
	}

	/// @notice Returns an ISVGTypes.Color based on a packed representation of r, g, and b
	/// @param packedColor The `ISVGTypes.Color` to convert, e.g. 0x835525
	/// @return color representing the packed input
	function fromPackedColor(uint24 packedColor) external pure returns (ISVGTypes.Color memory color) {
		return SVG.fromPackedColor(packedColor);
	}

	/// @notice Returns a mixed Color by balancing the ratio between `color1` and `color2`, with a total percentage (for overmixing and undermixing outside the source bounds)
	/// @param color1 The first `ISVGTypes.Color` to mix
	/// @param color2 The second `ISVGTypes.Color` to mix
	/// @param ratioPercentage The percentage ratio of `color1` over `color2` (e.g. 60 = 60% first, 40% second)
	/// @param totalPercentage The total percentage after mixing (for overmixing and undermixing outside the input colors)
	/// @return color representing the result of the mixture
	function mixColors(
		ISVGTypes.Color calldata color1,
		ISVGTypes.Color calldata color2,
		uint8 ratioPercentage,
		uint8 totalPercentage
	) external pure returns (ISVGTypes.Color memory color) {
		return SVG.mixColors(color1, color2, ratioPercentage, totalPercentage);
	}

	/// @notice Returns a proportionally-randomized Color between the start and stop colors using a random Color seed
	/// @param start The starting bound of the `ISVGTypes.Color` to randomize
	/// @param stop The stopping bound of the `ISVGTypes.Color` to randomize
	/// @param random An `ISVGTypes.Color` to use as a seed for randomization
	/// @return color representing the result of the randomization
	function randomizeColors(
		ISVGTypes.Color calldata start,
		ISVGTypes.Color calldata stop,
		ISVGTypes.Color calldata random
	) external pure returns (ISVGTypes.Color memory color) {
		return SVG.randomizeColors(start, stop, random);
	}
}
