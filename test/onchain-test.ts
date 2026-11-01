import { Buffer } from "node:buffer"
import assert from "node:assert/strict"
import { beforeEach, describe, it } from "node:test"
import { network } from "hardhat"

const { viem } = await network.create()

async function deployOnChain() {
	return viem.deployContract("OnChainMock")
}

type OnChain = Awaited<ReturnType<typeof deployOnChain>>

describe("OnChain", { concurrency: false }, function () {
	let onChain: OnChain

	beforeEach(async function () {
		onChain = await deployOnChain()
	})

	it("Should be base uri suitable for on-chain metadata", async function () {
		assert.equal(await onChain.read.baseURI(), "data:application/json;base64,")
	})

	it("Should be base uri suitable for on-chain svg", async function () {
		assert.equal(await onChain.read.baseSvgImageURI(), "data:image/svg+xml;base64,")
	})

	it("Should be attribute pair suitable for on-chain metadata attributes", async function () {
		const name = "Name"
		const value = "Dave"
		expectValidJson(await onChain.read.traitAttribute([name, value]), "trait_type", "value")
		assert.equal(await onChain.read.traitAttribute([name, value]), `{"trait_type":"${name}","value":"${value}"}`)
	})

	it("Should join contents with a comma", async function () {
		assert.equal(await onChain.read.commaSeparated(["", ""]), ",")
		assert.equal(await onChain.read.commaSeparated(["test1", "test2"]), "test1,test2")

		assert.equal(await onChain.read.commaSeparated(["", "", ""]), ",,")
		assert.equal(await onChain.read.commaSeparated(["test1", "test2", "test3"]), "test1,test2,test3")

		assert.equal(await onChain.read.commaSeparated(["", "", "", ""]), ",,,")
		assert.equal(await onChain.read.commaSeparated(["test1", "test2", "test3", "test4"]), "test1,test2,test3,test4")

		assert.equal(await onChain.read.commaSeparated(["", "", "", "", ""]), ",,,,")
		assert.equal(
			await onChain.read.commaSeparated(["test1", "test2", "test3", "test4", "test5"]),
			"test1,test2,test3,test4,test5",
		)

		assert.equal(await onChain.read.commaSeparated(["", "", "", "", "", ""]), ",,,,,")
		assert.equal(
			await onChain.read.commaSeparated(["test1", "test2", "test3", "test4", "test5", "test6"]),
			"test1,test2,test3,test4,test5,test6",
		)
	})

	it("Should be contents prefixed with a comma", async function () {
		assert.equal(await onChain.read.continuesWith([""]), ",")
		assert.equal(await onChain.read.continuesWith(["test"]), ",test")
	})

	it("Should be contents surrounded in squiggly brackets", async function () {
		assert.equal(await onChain.read.dictionary([""]), "{}")
		assert.equal(await onChain.read.dictionary(["test"]), "{test}")
	})

	it("Should be key/value pair with an array value", async function () {
		assert.equal(await onChain.read.keyValueArray(["", ""]), `"":[]`)
		assert.equal(await onChain.read.keyValueArray(["key", "array"]), `"key":[array]`)
	})

	it("Should be key/value pair with a string value", async function () {
		assert.equal(await onChain.read.keyValueString(["", ""]), `"":""`)
		assert.equal(await onChain.read.keyValueString(["key", "string"]), `"key":"string"`)
	})

	it("Should be an encoded SVG image URI", async function () {
		const svg = simpleSvgImage()
		const encoded = await onChain.read.svgImageURI([svg])
		const buffer = Buffer.from(svg, "utf-8")
		assert.equal(encoded, `data:image/svg+xml;base64,${buffer.toString("base64")}`)
	})

	it("Should combine into valid metadata", async function () {
		const metadata = await simpleNftMetadata()
		expectValidJson(metadata, "name", "attributes", "image")
	})

	it("Should be an encoded metadata URI", async function () {
		const metadata = await simpleNftMetadata()
		const encoded = await onChain.read.tokenURI([metadata])
		const buffer = Buffer.from(metadata, "utf-8")
		assert.equal(encoded, `data:application/json;base64,${buffer.toString("base64")}`)
	})

	async function simpleNftMetadata() {
		const name = await onChain.read.keyValueString(["name", "nft"])
		const colorAttribute = await onChain.read.traitAttribute(["color", "blue"])
		const sizeAttribute = await onChain.read.traitAttribute(["size", "small"])
		const attributes = await onChain.read.keyValueArray([
			"attributes",
			`${colorAttribute}${await onChain.read.continuesWith([sizeAttribute])}`,
		])
		const image = await onChain.read.keyValueString(["image", await onChain.read.svgImageURI([simpleSvgImage()])])
		const contents =
			`${name}${await onChain.read.continuesWith([attributes])}${await onChain.read.continuesWith([image])}`
		return onChain.read.dictionary([contents]) as Promise<string>
	}

	function simpleSvgImage() {
		return (
			"<svg viewBox='0 0 1 2' xmlns='http://www.w3.org/2000/svg' version='1.1'>" +
			"<path id='bottom' d='M0 2 L1 2 1 1 0 1 Z' fill='rgb(65,176,246)'/>" +
			"<path id='top' d='M0 1 L1 1 1 0 0 0 Z' fill='rgb(240,240,240)'/></svg>"
		)
	}

	function expectValidJson(input: unknown, ...expectedKeys: string[]) {
		const json = JSON.parse(input as string) as Record<string, unknown>
		assert.notEqual(json, null)
		assert.notEqual(json, undefined)
		for (const expectedKey of expectedKeys) {
			assert.notEqual(json[expectedKey], undefined, `failed key = ${expectedKey}`)
		}
	}
})
