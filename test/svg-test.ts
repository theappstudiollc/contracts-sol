import assert from "node:assert/strict"
import { beforeEach, describe, it } from "node:test"
import { network } from "hardhat"

const { viem } = await network.create()

type Color = { red: number; green: number; blue: number; alpha: number }

async function deploySvg() {
	return viem.deployContract("SVGMock")
}

type Svg = Awaited<ReturnType<typeof deploySvg>>

describe("SVG", { concurrency: false }, function () {
	let svg: Svg
	const black: Color = { red: 0x0, green: 0x0, blue: 0x0, alpha: 0xff }
	const one: Color = { red: 0x1, green: 0x1, blue: 0x1, alpha: 0xff }
	const white: Color = { red: 0xff, green: 0xff, blue: 0xff, alpha: 0xff }
	const zeroOneTwo: Color = { red: 0x0, green: 0x1, blue: 0x2, alpha: 0xff }
	const middleRandom: Color = { red: 126, green: 126, blue: 128, alpha: 0xff } // rgb even, results in 50%
	const brightestRandom: Color = { red: 254, green: 254, blue: 254, alpha: 0xff } // rgb even, results in 100%
	const tight: Color = { red: 0x43, green: 0x11, blue: 0xda, alpha: 0xff }

	beforeEach(async function () {
		svg = await deploySvg()
	})

	it("Should be floor color", async function () {
		expectColorToEqual(await svg.read.randomizeColors([black, white, black]), 0x000000)
		expectColorToEqual(await svg.read.randomizeColors([white, black, black]), 0x000000)
	})

	it("Should be middle color", async function () {
		expectColorToEqual(await svg.read.randomizeColors([black, white, middleRandom]), 0x7f7f7f)
		expectColorToEqual(await svg.read.randomizeColors([white, black, middleRandom]), 0x7f7f7f)
	})

	it("Should be ceiling color", async function () {
		expectColorToEqual(await svg.read.randomizeColors([black, white, brightestRandom]), 0xffffff)
		expectColorToEqual(await svg.read.randomizeColors([white, black, brightestRandom]), 0xffffff)
	})

	it("Should not crash with tight color", async function () {
		expectColorToEqual(await svg.read.randomizeColors([black, black, tight]), 0x000000, "1")
		expectColorToEqual(await svg.read.randomizeColors([black, one, tight]), 0x000000, "2")
		expectColorToEqual(await svg.read.randomizeColors([one, one, tight]), 0x010101, "3")
	})

	it("Should spread randomness evenly", async function () {
		// NOTE: Focus on one color component to ensure a fast test
		const redHash = new Map<number, number>()
		for (let component = 0; component < 256; component++) {
			const randomized = (await svg.read.randomizeColors([
				black,
				white,
				{ red: component, green: component, blue: component, alpha: 0xff },
			])) as Color
			const red = Number(randomized.red)
			const count = redHash.get(red)
			if (count === undefined) redHash.set(red, 1)
			else redHash.set(red, count + 1)
		}
		// Each bucket of red should be within 1-3 (expecting 153 buckets)
		const valueHash = new Map<number, number>()
		for (const [, value] of redHash) {
			closeTo(value, 2, 1)
			const count = valueHash.get(value)
			if (count === undefined) valueHash.set(value, 1)
			else valueHash.set(value, count + 1)
		}
		// The counts within each bucket should be as tight a ratio as possible
		const bucketDistribution = redHash.size / (1 + 2 + 3) // = 25.5
		for (const [key, value] of valueHash) {
			closeTo(value, bucketDistribution * (4 - key), 0.5)
		}
	})

	it("Should generate proper svg attributes", async function () {
		const width = 180
		const height = 360
		assert.equal(
			await svg.read.svgAttributes([BigInt(width), BigInt(height)]),
			` viewBox='0 0 ${width} ${height}' xmlns='http://www.w3.org/2000/svg'`,
		)
	})

	it("Should generate proper path element", async function () {
		assert.equal(await svg.read.createElement(["path", "", ""]), "<path/>")
		assert.equal(await svg.read.createElement(["path", " id='name'", ""]), "<path id='name'/>")
		assert.equal(await svg.read.createElement(["path", "", "contents"]), "<path>contents</path>")
		assert.equal(
			await svg.read.createElement(["path", " id='name'", "contents"]),
			"<path id='name'>contents</path>",
		)
	})

	it("Should generate rgb color attribute values", async function () {
		assert.equal(await svg.read.colorAttributeRGBValue([black]), "rgb(0,0,0)")
		assert.equal(await svg.read.colorAttributeRGBValue([one]), "rgb(1,1,1)")
		assert.equal(await svg.read.colorAttributeRGBValue([zeroOneTwo]), "rgb(0,1,2)")
		assert.equal(await svg.read.colorAttributeRGBValue([white]), "rgb(255,255,255)")
	})

	it("Should generate url color attribute values", async function () {
		assert.equal(await svg.read.colorAttributeURLValue(["testId"]), "url(#testId)")
	})

	it("Should generate correct svg color attribute strings", async function () {
		const rgbColor = await svg.read.colorAttributeRGBValue([zeroOneTwo])
		assert.equal(await svg.read.colorAttribute([0, rgbColor]), " fill='rgb(0,1,2)'")
		assert.equal(await svg.read.colorAttribute([1, rgbColor]), " stroke='rgb(0,1,2)'")
		assert.equal(await svg.read.colorAttribute([2, rgbColor]), " stop-color='rgb(0,1,2)'")
	})

	it("Should correctly convert packed colors", async function () {
		expectColorToEqual(await svg.read.fromPackedColor([0x000000]), 0x000000, "black")
		expectColorToEqual(await svg.read.fromPackedColor([0x010101]), 0x010101, "one")
		expectColorToEqual(await svg.read.fromPackedColor([0xffffff]), 0xffffff, "white")
	})

	it("Should generate svg color type error", async function () {
		// 3 is outside ColorAttribute, so ABI decoding reverts before the stroke fallback.
		const rgbColor = await svg.read.colorAttributeRGBValue([zeroOneTwo])
		await viem.assertions.revert(svg.read.colorAttribute([3, rgbColor]))
	})

	it("Should brighten by 0%", async function () {
		expectColorToEqual(await svg.read.brightenColor([black, 0, 0]), 0x000000, "black->black")
		expectColorToEqual(await svg.read.brightenColor([black, 0, 1]), 0x010101, "black->one")
		expectColorToEqual(await svg.read.brightenColor([one, 0, 0]), 0x010101, "one->one")
		expectColorToEqual(await svg.read.brightenColor([white, 0, 0]), 0xffffff, "max limit")
	})

	it("Should brighten by 3%", async function () {
		expectColorToEqual(await svg.read.brightenColor([black, 3, 0]), 0x000000, "black->black")
		expectColorToEqual(await svg.read.brightenColor([black, 3, 1]), 0x010101, "black->one")
		expectColorToEqual(await svg.read.brightenColor([one, 3, 0]), 0x010101, "one->one")
		expectColorToEqual(
			await svg.read.brightenColor([{ red: 0x21, green: 0x21, blue: 0x21, alpha: 0xff }, 3, 0]),
			0x212121,
			"before threshold",
		)
		expectColorToEqual(
			await svg.read.brightenColor([{ red: 0x22, green: 0x22, blue: 0x22, alpha: 0xff }, 3, 0]),
			0x232323,
			"after threshold",
		)
		expectColorToEqual(await svg.read.brightenColor([white, 3, 0]), 0xffffff, "max limit")
		expectColorToEqual(await svg.read.brightenColor([white, 3, 1]), 0xffffff, "max limit + 1")
	})

	it("Should brighten by 100%", async function () {
		expectColorToEqual(await svg.read.brightenColor([black, 100, 2]), 0x020202, "black->2")
		expectColorToEqual(await svg.read.brightenColor([one, 100, 0]), 0x020202, "one->two")
		expectColorToEqual(await svg.read.brightenColor([white, 100, 0]), 0xffffff, "max limit")
		expectColorToEqual(await svg.read.brightenColor([white, 100, 1]), 0xffffff, "max limit + 1")
	})

	it("Should revert with RatioInvalid", async function () {
		await viem.assertions.revertWithCustomError(
			svg.read.mixColors([black, white, 101, 100]),
			svg,
			"RatioInvalid",
		)
	})

	it("Should mix colors matching black", async function () {
		expectColorToEqual(await svg.read.mixColors([black, white, 100, 100]), 0x000000, "black/white 100")
		expectColorToEqual(await svg.read.mixColors([black, white, 100, 97]), 0x000000, "black/white 97")
		expectColorToEqual(await svg.read.mixColors([black, white, 100, 103]), 0x000000, "black/white 103")
	})

	it("Should mix colors matching midpoint", async function () {
		expectColorToEqual(await svg.read.mixColors([black, white, 50, 100]), 0x7f7f7f, "black/white 50%")
	})

	it("Should mix colors matching white", async function () {
		expectColorToEqual(await svg.read.mixColors([black, white, 0, 100]), 0xffffff, "black/white 100")
		expectColorToEqual(await svg.read.mixColors([black, white, 0, 103]), 0xffffff, "black/white 103")
	})

	it("Should undermix white and overmix black", async function () {
		expectColorToEqual(await svg.read.mixColors([black, white, 99, 103]), 0x020202, "black/white 103")
		expectColorToEqual(await svg.read.mixColors([black, white, 0, 97]), 0xf7f7f7, "black/white 97")
	})

	function expectColorToEqual(color: unknown, expected: number, message = "") {
		const rgb = color as { red: number | bigint; green: number | bigint; blue: number | bigint }
		assert.equal(Number(rgb.red), expected >> 16, `${message}: red fail`)
		assert.equal(Number(rgb.green), (expected & 0xff00) >> 8, `${message}: green fail`)
		assert.equal(Number(rgb.blue), expected & 0xff, `${message}: blue fail`)
	}
})

function closeTo(actual: number, expected: number, delta: number, message?: string) {
	assert.ok(Math.abs(actual - expected) <= delta, message ?? `${actual} not within ${delta} of ${expected}`)
}
