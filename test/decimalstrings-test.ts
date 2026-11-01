import assert from "node:assert/strict"
import { beforeEach, describe, it } from "node:test"
import { network } from "hardhat"

const { viem } = await network.create()

async function deployDecimalStrings() {
	return viem.deployContract("DecimalStringsMock")
}

type DecimalStrings = Awaited<ReturnType<typeof deployDecimalStrings>>

describe("DecimalStrings", { concurrency: false }, function () {
	let decimalStrings: DecimalStrings

	beforeEach(async function () {
		decimalStrings = await deployDecimalStrings()
	})

	it("Should return formatted number as string with 0 to 18 decimals", async function () {
		for (let decimal = 0; decimal < 18; decimal++) {
			const divisor = 10 ** decimal
			for (const value of [1, 10, 100, 1234, 987654321, 9876543210]) {
				const expected = (value / divisor).toFixed(decimal)
				const isNegative = value < 0
				const description = `toDecimalString(${Math.abs(value)},${decimal},${isNegative})`
				assert.equal(
					await decimalStrings.read.toDecimalString([BigInt(Math.abs(value)), BigInt(decimal), isNegative]),
					expected,
					description,
				)
			}
		}
	})

	it("Should return negative formatted number as string with 0 to 18 decimals", async function () {
		for (let decimal = 0; decimal < 18; decimal++) {
			const divisor = 10 ** decimal
			for (const value of [-1, -10, -100, -1234, -987654321, -9876543210]) {
				const expected = (value / divisor).toFixed(decimal)
				const isNegative = value < 0
				const description = `toDecimalString(${Math.abs(value)},${decimal},${isNegative})`
				assert.equal(
					await decimalStrings.read.toDecimalString([BigInt(Math.abs(value)), BigInt(decimal), isNegative]),
					expected,
					description,
				)
			}
		}
	})

	it("Should return 0 as string with 0 to 18 decimals", async function () {
		const value = 0
		for (let decimal = 0; decimal < 18; decimal++) {
			const divisor = 10 ** decimal
			const expected = (value / divisor).toFixed(decimal)
			const isNegative = value < 0
			const description = `toDecimalString(${Math.abs(value)},${decimal},${isNegative})`
			assert.equal(
				await decimalStrings.read.toDecimalString([BigInt(Math.abs(value)), BigInt(decimal), isNegative]),
				expected,
				description,
			)
		}
	})
})
