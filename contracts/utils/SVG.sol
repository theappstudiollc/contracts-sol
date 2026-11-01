// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {Strings} from "@openzeppelin/contracts/utils/Strings.sol";
import {ISVGTypes} from "../interfaces/ISVGTypes.sol";
import {OnChain} from "./OnChain.sol";
import {RatioInvalid} from "./SVGErrors.sol";

/// @title SVG image library
/// @notice These methods are best suited towards view/pure only function calls (ALL the way through the call stack).
/**
 * @dev These methods are best suited towards view/pure only function calls (ALL the way through the call stack).
 * Do not waste gas using these methods in functions that also update state, unless your need requires it.
 */
library SVG {
	using Strings for uint256;

	/// @notice Returns a named element based on the supplied attributes and contents
	/// @dev attributes and contents is usually generated from string.concat, attributes is expecting a leading space
	/// @param name The name of the element
	/// @param attributes The attributes of the element, with a leading space
	/// @param contents The contents of the element
	/// @return a string representing the whole element
	function createElement(
		string memory name,
		string memory attributes,
		string memory contents
	) internal pure returns (string memory) {
		return
			string.concat(
				"<",
				bytes(attributes).length == 0 ? name : string.concat(name, attributes),
				bytes(contents).length == 0 ? "/>" : string.concat(">", contents, "</", name, ">")
			);
	}

	/// @notice Returns the root SVG attributes based on the supplied width and height
	/// @dev includes necessary leading space for createElement's `attributes` parameter
	/// @param width The width of the SVG view box
	/// @param height The height of the SVG view box
	/// @return a string representing the root SVG attributes, including a leading space
	function svgAttributes(uint256 width, uint256 height) internal pure returns (string memory) {
		return
			string.concat(
				" viewBox='0 0 ",
				width.toString(),
				" ",
				height.toString(),
				"' xmlns='http://www.w3.org/2000/svg'"
			);
	}

	/// @notice Returns an SVG color attribute for the given `ISVGTypes.ColorAttribute` and value: ` fill='value'` for
	/// `Fill`, ` stop-color='value'` for `Stop` and ` stroke='value'` otherwise, where the value is already formatted,
	/// such as the result of `colorAttributeRGBValue` or `colorAttributeURLValue`
	/// @dev The result always starts with a space
	/// @param attribute The `ISVGTypes.ColorAttribute` of the desired attribute
	/// @param value The already formatted color value
	/// @return a string representing a color attribute in an SVG element
	function colorAttribute(
		ISVGTypes.ColorAttribute attribute,
		string memory value
	) internal pure returns (string memory) {
		if (attribute == ISVGTypes.ColorAttribute.Fill) return _attribute("fill", value);
		if (attribute == ISVGTypes.ColorAttribute.Stop) return _attribute("stop-color", value);
		return _attribute("stroke", value); // Fallback to Stroke
	}

	/// @notice Returns an RGB color attribute value
	/// @param color The `ISVGTypes.Color` of the color
	/// @return a string representing the rgb(r,g,b) value
	function colorAttributeRGBValue(ISVGTypes.Color memory color) internal pure returns (string memory) {
		return
			_colorValue(
				ISVGTypes.ColorAttributeKind.RGB,
				OnChain.commaSeparated(
					uint256(color.red).toString(),
					uint256(color.green).toString(),
					uint256(color.blue).toString()
				)
			);
	}

	/// @notice Returns a URL color attribute value
	/// @param url The id inside `url(#...)`
	/// @return a string representing the `url(#id)` attribute value
	function colorAttributeURLValue(string memory url) internal pure returns (string memory) {
		return _colorValue(ISVGTypes.ColorAttributeKind.URL, url);
	}

	/// @notice Returns an `ISVGTypes.Color` that is brightened by the provided percentage
	/// @dev Alpha is copied from `source` unchanged
	/// @param source The `ISVGTypes.Color` to brighten
	/// @param percentage The percentage of brightness to apply
	/// @param minimumBump A minimum increase for red, green, and blue so dark colors also brighten
	/// @return color the brightened `ISVGTypes.Color`
	function brightenColor(
		ISVGTypes.Color memory source,
		uint8 percentage,
		uint8 minimumBump
	) internal pure returns (ISVGTypes.Color memory color) {
		color.red = _brightenComponent(source.red, percentage, minimumBump);
		color.green = _brightenComponent(source.green, percentage, minimumBump);
		color.blue = _brightenComponent(source.blue, percentage, minimumBump);
		color.alpha = source.alpha;
	}

	/// Returns an `ISVGTypes.Color` based on a packed representation of r, g, and b
	/// @notice Useful for code where you want to utilize rgb hex values provided by a designer (e.g. #835525)
	/// @dev Alpha will be hard-coded to 100% opacity
	/// @param packedColor A packed `uint24` RGB value such as `0x835525`
	/// @return color representing the packed input
	function fromPackedColor(uint24 packedColor) internal pure returns (ISVGTypes.Color memory color) {
		color.red = uint8(packedColor >> 16);
		color.green = uint8(packedColor >> 8);
		color.blue = uint8(packedColor);
		color.alpha = 0xFF;
	}

	/// @notice Returns a mixed Color by balancing the ratio of `color1` over `color2`, with a total percentage (for overmixing and undermixing outside the source bounds)
	/// @dev Reverts with `RatioInvalid()` if `ratioPercentage` is > 100
	/// @param color1 The first `ISVGTypes.Color` to mix
	/// @param color2 The second `ISVGTypes.Color` to mix
	/// @param ratioPercentage The percentage ratio of `color1` over `color2` (e.g. 60 = 60% first, 40% second)
	/// @param totalPercentage The total percentage after mixing (for overmixing and undermixing outside the input colors)
	/// @return color representing the result of the mixture
	function mixColors(
		ISVGTypes.Color memory color1,
		ISVGTypes.Color memory color2,
		uint8 ratioPercentage,
		uint8 totalPercentage
	) internal pure returns (ISVGTypes.Color memory color) {
		if (ratioPercentage > 100) revert RatioInvalid();
		color.red = _mixComponents(color1.red, color2.red, ratioPercentage, totalPercentage);
		color.green = _mixComponents(color1.green, color2.green, ratioPercentage, totalPercentage);
		color.blue = _mixComponents(color1.blue, color2.blue, ratioPercentage, totalPercentage);
		color.alpha = _mixComponents(color1.alpha, color2.alpha, ratioPercentage, totalPercentage);
	}

	/// @notice Returns a proportionally-randomized color between the start and stop colors using a random color seed
	/// @dev Uses one shared percent between the lower and upper bounds. Swapping start and stop does not change the
	/// result, and alpha is `0xFF`
	/// @param start One bound of the `ISVGTypes.Color` to randomize
	/// @param stop The other bound of the `ISVGTypes.Color` to randomize
	/// @param random An `ISVGTypes.Color` to use as a seed for randomization
	/// @return color representing the result of the randomization
	function randomizeColors(
		ISVGTypes.Color memory start,
		ISVGTypes.Color memory stop,
		ISVGTypes.Color memory random
	) internal pure returns (ISVGTypes.Color memory color) {
		unchecked {
			// `percent` calculation is always within uint8 because of % 101
			uint8 percent = uint8(
				((1320 * (uint256(random.red) + uint256(random.green) + uint256(random.blue))) / 10000) % 101
			); // Range is from 0-100
			color.red = _randomizeComponent(start.red, stop.red, random.red, percent);
			color.green = _randomizeComponent(start.green, stop.green, random.green, percent);
			color.blue = _randomizeComponent(start.blue, stop.blue, random.blue, percent);
			color.alpha = 0xFF;
		}
	}

	function _attribute(string memory name, string memory contents) private pure returns (string memory) {
		return string.concat(" ", name, "='", contents, "'");
	}

	function _brightenComponent(
		uint8 component,
		uint8 percentage,
		uint8 minimumBump
	) private pure returns (uint8 result) {
		unchecked {
			// `brightenedComponent` is always >= `wideComponent` because of the +100
			uint256 wideComponent = uint256(component);
			uint256 brightenedComponent = (wideComponent * (uint256(percentage) + 100)) / 100;
			uint256 wideMinimumBump = uint256(minimumBump);
			if (brightenedComponent - wideComponent < wideMinimumBump) {
				brightenedComponent = wideComponent + wideMinimumBump;
			}
			if (brightenedComponent > 0xFF) {
				result = 0xFF; // Clamp to 8 bits
			} else {
				result = uint8(brightenedComponent);
			}
		}
	}

	function _colorValue(
		ISVGTypes.ColorAttributeKind attributeKind,
		string memory contents
	) private pure returns (string memory) {
		return string.concat(attributeKind == ISVGTypes.ColorAttributeKind.RGB ? "rgb(" : "url(#", contents, ")");
	}

	function _mixComponents(
		uint8 component1,
		uint8 component2,
		uint8 ratioPercentage,
		uint8 totalPercentage
	) private pure returns (uint8 component) {
		unchecked {
			// `ratioPercentage` is <= 100 because of the check in mixColors()
			uint256 mixedComponent =
				((uint256(component1) * ratioPercentage + uint256(component2) * (100 - uint256(ratioPercentage))) *
					uint256(totalPercentage)) / 10000;
			if (mixedComponent > 0xFF) {
				component = 0xFF; // Clamp to 8 bits
			} else {
				component = uint8(mixedComponent);
			}
		}
	}

	function _randomizeComponent(
		uint8 start,
		uint8 stop,
		uint8 random,
		uint8 percent
	) private pure returns (uint8 component) {
		if (start == stop) {
			component = start;
		} else {
			// This is the standard case
			(uint8 floor, uint8 ceiling) = start < stop ? (start, stop) : (stop, start);
			unchecked {
				// `ceiling` is always > `floor`, thus -1 from `random` is ok
				component = floor + uint8((uint256(ceiling - (random & 0x01) - floor) * uint256(percent)) / 100);
			}
		}
	}
}
