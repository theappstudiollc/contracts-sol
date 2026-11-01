import assert from "node:assert/strict"
import { readdirSync, readFileSync, statSync } from "node:fs"
import { dirname, join } from "node:path"
import { fileURLToPath } from "node:url"
import { artifacts } from "hardhat"
import { describe, it } from "node:test"

const packageRoot = join(dirname(fileURLToPath(import.meta.url)), "..")

const baseInterface = [
	"// SPDX-License-Identifier: MIT",
	"pragma solidity ^0.8.24;",
	"",
	"/// @title Interface for definiting a subscribable service",
	"/// @notice Interface for definiting a subscribable service",
	"interface ISubscribableService {",
	"\t/// @notice Returns the one-time price (in Wei) for access to all functions in a subscribable service",
	"\tfunction subscriptionPrice() external returns (uint256);",
	"",
	"\t/// @notice Returns whether the subscriber at address is subscribed to the service",
	"\t/// @param subscriber The address for which the current subscription status is desired",
	"\t/// @return A bool declaring whether the `subscriber` address has a subscription to the service",
	"\tfunction isSubscribed(address subscriber) external returns (bool);",
	"",
	"\t/// @notice Subscribes to the service, passing in the subscriptionPrice as payable",
	"\t/// @param subscriber The address that is allowed to make calls to the service",
	"\tfunction subscribe(address subscriber) external payable;",
	"}",
	"",
].join("\n")

const expectedSignatures: Record<string, string[]> = {
	"contracts/interfaces/ISVGTypes.sol": [],
	"contracts/interfaces/ISubscribableService.sol": [
		"function subscriptionPrice() external view returns (uint256)",
		"function isSubscribed(address subscriber) external view returns (bool)",
		"function subscribe(address subscriber) external payable",
	],
	"contracts/utils/DecimalStrings.sol": [
		"function toDecimalString(uint256 value, uint256 decimals, bool isNegative) internal pure returns (bytes memory)",
	],
	"contracts/utils/OnChain.sol": [
		"function baseSvgImageURI() internal pure returns (string memory)",
		"function baseURI() internal pure returns (string memory)",
		"function commaSeparated(string memory contents1, string memory contents2) internal pure returns (string memory)",
		"function commaSeparated(string memory contents1, string memory contents2, string memory contents3) internal pure returns (string memory)",
		"function commaSeparated(string memory contents1, string memory contents2, string memory contents3, string memory contents4) internal pure returns (string memory)",
		"function commaSeparated(string memory contents1, string memory contents2, string memory contents3, string memory contents4, string memory contents5) internal pure returns (string memory)",
		"function commaSeparated(string memory contents1, string memory contents2, string memory contents3, string memory contents4, string memory contents5, string memory contents6) internal pure returns (string memory)",
		"function continuesWith(string memory contents) internal pure returns (string memory)",
		"function dictionary(string memory contents) internal pure returns (string memory)",
		"function keyValueArray(string memory key, string memory value) internal pure returns (string memory)",
		"function keyValueString(string memory key, string memory value) internal pure returns (string memory)",
		"function svgImageURI(string memory svg) internal pure returns (string memory)",
		"function tokenURI(string memory metadata) internal pure returns (string memory)",
		"function traitAttribute(string memory name, string memory value) internal pure returns (string memory)",
	],
	"contracts/utils/Randomization.sol": [
		"function randomIndex(uint8 random, uint8[] memory percentages) internal pure returns (uint256)",
		"function randomSeed(uint256 initialSeed) internal view returns (uint256)",
	],
	"contracts/utils/RandomizationErrors.sol": [],
	"contracts/utils/SVG.sol": [
		"function createElement(string memory name, string memory attributes, string memory contents) internal pure returns (string memory)",
		"function svgAttributes(uint256 width, uint256 height) internal pure returns (string memory)",
		"function colorAttribute(ISVGTypes.ColorAttribute attribute, string memory value) internal pure returns (string memory)",
		"function colorAttributeRGBValue(ISVGTypes.Color memory color) internal pure returns (string memory)",
		"function colorAttributeURLValue(string memory url) internal pure returns (string memory)",
		"function brightenColor(ISVGTypes.Color memory source, uint8 percentage, uint8 minimumBump) internal pure returns (ISVGTypes.Color memory color)",
		"function fromPackedColor(uint24 packedColor) internal pure returns (ISVGTypes.Color memory color)",
		"function mixColors(ISVGTypes.Color memory color1, ISVGTypes.Color memory color2, uint8 ratioPercentage, uint8 totalPercentage) internal pure returns (ISVGTypes.Color memory color)",
		"function randomizeColors(ISVGTypes.Color memory start, ISVGTypes.Color memory stop, ISVGTypes.Color memory random) internal pure returns (ISVGTypes.Color memory color)",
		"function _attribute(string memory name, string memory contents) private pure returns (string memory)",
		"function _brightenComponent(uint8 component, uint8 percentage, uint8 minimumBump) private pure returns (uint8 result)",
		"function _colorValue(ISVGTypes.ColorAttributeKind attributeKind, string memory contents) private pure returns (string memory)",
		"function _mixComponents(uint8 component1, uint8 component2, uint8 ratioPercentage, uint8 totalPercentage) private pure returns (uint8 component)",
		"function _randomizeComponent(uint8 start, uint8 stop, uint8 random, uint8 percent) private pure returns (uint8 component)",
	],
	"contracts/utils/SVGErrors.sol": [],
	"contracts/utils/SubscribableService.sol": [
		"function subscriptionPrice() public view returns (uint256)",
		"function isSubscribed(address subscriber) external view returns (bool)",
		"function subscribe(address subscriber) external payable",
	],
}

function solidityFiles(relativeDir: string): string[] {
	const found: string[] = []
	const walk = (absoluteDir: string, current: string) => {
		for (const name of readdirSync(absoluteDir)) {
			const absolute = join(absoluteDir, name)
			const relative = `${current}/${name}`
			if (statSync(absolute).isDirectory()) walk(absolute, relative)
			else if (name.endsWith(".sol")) found.push(relative)
		}
	}
	walk(join(packageRoot, relativeDir), relativeDir)
	return found
}

function normalizeSignature(signature: string): string {
	return signature
		.replace(/\s+/g, " ")
		.replace(/\(\s+/g, "(")
		.replace(/\s+\)/g, ")")
		.replace(/\s+,/g, ",")
		.replace(/,\s+/g, ", ")
		.trim()
}

function functionSignatures(text: string): string[] {
	const code = text.replace(/\/\*[\s\S]*?\*\//g, "").replace(/\/\/.*$/gm, "")
	return [...code.matchAll(/function\s+[\w]+\s*\([^;{]*\)[^{;]*/g)].map((match) => normalizeSignature(match[0]))
}

describe("Signatures", function () {
	it("Adds view to subscriptionPrice and isSubscribed and spells defining, changing nothing else in ISubscribableService", function () {
		const text = readFileSync(join(packageRoot, "contracts/interfaces/ISubscribableService.sol"), "utf8")
		assert.equal(text.includes("definiting"), false)
		assert.equal(text.includes("Interface for defining a subscribable service"), true)
		assert.equal(text.includes("function subscriptionPrice() external view returns (uint256)"), true)
		assert.equal(text.includes("function isSubscribed(address subscriber) external view returns (bool)"), true)
		const rolledBack = text
			.split("Interface for defining a subscribable service")
			.join("Interface for definiting a subscribable service")
			.split("function subscriptionPrice() external view returns (uint256)")
			.join("function subscriptionPrice() external returns (uint256)")
			.split("function isSubscribed(address subscriber) external view returns (bool)")
			.join("function isSubscribed(address subscriber) external returns (bool)")
		assert.equal(rolledBack, baseInterface)
	})

	it("Keeps utils and interface function signatures, except those two view declarations", function () {
		const actualFiles = [...solidityFiles("contracts/interfaces"), ...solidityFiles("contracts/utils")].sort()
		assert.deepEqual(actualFiles, Object.keys(expectedSignatures).sort())
		for (const relative of actualFiles) {
			assert.deepEqual(
				functionSignatures(readFileSync(join(packageRoot, relative), "utf8")),
				expectedSignatures[relative],
				relative,
			)
		}
	})

	it("Compiles subscriptionPrice and isSubscribed as view and leaves subscribe payable", async function () {
		const artifact = await artifacts.readArtifact("contracts/interfaces/ISubscribableService.sol:ISubscribableService")
		const mutability = new Map<string, string>()
		for (const item of artifact.abi) {
			assert.equal(item.type, "function")
			const name = item.name
			const stateMutability = item.stateMutability
			assert.equal(typeof name, "string")
			assert.equal(typeof stateMutability, "string")
			mutability.set(name, stateMutability)
		}
		assert.equal(mutability.size, 3)
		assert.equal(mutability.get("subscriptionPrice"), "view")
		assert.equal(mutability.get("isSubscribed"), "view")
		assert.equal(mutability.get("subscribe"), "payable")
	})
})
