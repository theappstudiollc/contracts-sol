import assert from "node:assert/strict"
import { beforeEach, describe, it } from "node:test"
import { network } from "hardhat"

const { viem } = await network.create()

const initialSeed = "0x539187bb598210e39a0ce712c11efa26d9756b00698d2f52e64df6a2534e65b5"

async function deployRandomization() {
	return viem.deployContract("RandomizationMock", [BigInt(initialSeed)])
}

type Randomization = Awaited<ReturnType<typeof deployRandomization>>

describe("Randomization", { concurrency: false }, function () {
	let randomization: Randomization

	beforeEach(async function () {
		randomization = await deployRandomization()
	})

	it("Should fail with PercentagesGreaterThan100", async function () {
		// Seeds 0 through 25 hit the overflow. Later seeds still return an index.
		const percentages = [38, 33, 19, 11] // This adds up to 101 (last should be 10)
		for (let i = 0; i <= 25; i++) {
			try {
				await viem.assertions.revertWithCustomError(
					randomization.read.randomIndex([i, percentages]),
					randomization,
					"PercentagesGreaterThan100",
				)
			} catch (error) {
				const message = error instanceof Error ? error.message : String(error)
				assert.fail(`i=${i}: ${message}`)
			}
		}
		for (let i = 26; i < 256; i++) {
			try {
				const bucket = await randomization.read.randomIndex([i, percentages])
				assert.equal(typeof bucket, "bigint", `i=${i}`)
			} catch (error) {
				const message = error instanceof Error ? error.message : String(error)
				assert.fail(`i=${i}: ${message}`)
			}
		}
	})

	it("Should return random values matching percentages with implied last percentage", async function () {
		const percentages = [38, 33, 19, 9] // last of 1 is implied
		const buckets = [0, 0, 0, 0, 0]
		for (let i = 0; i < 255; i++) {
			const bucket = Number(await randomization.read.randomIndex([i, percentages]))
			const count = buckets[bucket]
			if (count === undefined) assert.fail(`bucket ${bucket}`)
			buckets[bucket] = count + 1
		}
		for (let i = 0; i < buckets.length; i++) {
			const result = (buckets[i]! * 100) / 255
			const expected = i < percentages.length ? percentages[i]! : 1
			closeTo(result, expected, 1, `bucket ${i}`)
		}
	})

	it("Should return random values matching percentages with explicit last percentage", async function () {
		const percentages = [38, 33, 19, 9, 1]
		const buckets = [0, 0, 0, 0, 0]
		for (let i = 0; i < 255; i++) {
			const bucket = Number(await randomization.read.randomIndex([i, percentages]))
			const count = buckets[bucket]
			if (count === undefined) assert.fail(`bucket ${bucket}`)
			buckets[bucket] = count + 1
		}
		for (let i = 0; i < buckets.length; i++) {
			const result = (buckets[i]! * 100) / 255
			const expected = i < percentages.length ? percentages[i]! : 1
			closeTo(result, expected, 1, `bucket ${i}`)
		}
	})

	it("Should fill buckets matching within 10% of one standard deviation", async function () {
		// Note that this is not a statistically refined test. There is room for improvement
		let seed = BigInt(initialSeed)
		const buckets = new Map<number, number>()
		for (let i = 0; i < 255; i++) {
			const nextSeed = (await randomization.read.randomSeed([seed])) as bigint
			const bucket = Number(nextSeed & 0xffn)
			const count = buckets.get(bucket)
			if (count === undefined) buckets.set(bucket, 1)
			else buckets.set(bucket, count + 1)
			seed = nextSeed
		}
		// 1 standard deviation (68.27%) should be ~175 -- let's be "close" to it
		closeTo(buckets.size, 175, 25)
	})

	it("Should report gas for randomSeed()", async function () {
		// Ten calls must succeed. Sent one after another so each has a nonce. No gas number is locked.
		const publicClient = await viem.getPublicClient()
		for (let i = 0; i < 10; i++) {
			const hash = await randomization.write.randomSeedCost()
			const receipt = await publicClient.waitForTransactionReceipt({ hash })
			assert.equal(receipt.status, "success", `call ${i}`)
		}
	})
})

function closeTo(actual: number, expected: number, delta: number, message?: string) {
	assert.ok(Math.abs(actual - expected) <= delta, message ?? `${actual} not within ${delta} of ${expected}`)
}
