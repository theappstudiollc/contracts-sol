// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

/// @title ISVG image library types interface
/// @notice Allows Solidity files to reference the library's input and return types without referencing the library itself
/// @dev Allows Solidity files to reference the library's input and return types without referencing the library itself
interface ISVGTypes {
	/// Represents a color in RGB format with alpha
	struct Color {
		uint8 red;
		uint8 green;
		uint8 blue;
		uint8 alpha;
	}

	/// Represents a color attribute in an SVG image file
	enum ColorAttribute {
		Fill,
		Stroke,
		Stop
	}

	/// Represents the kind of color attribute in an SVG image file
	enum ColorAttributeKind {
		RGB,
		URL
	}
}
