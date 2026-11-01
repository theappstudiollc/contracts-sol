import assert from "node:assert/strict"
import { beforeEach, describe, it } from "node:test"
import { network } from "hardhat"
import { getAddress, parseEther, zeroAddress, type Address } from "viem"

const { viem, networkHelpers } = await network.create()

const subscriptionPrice = 0.01 // ETH

async function deploySubscribableService() {
	return viem.deployContract("SubscribableServiceMock", [parseEther(subscriptionPrice.toString())])
}

type SubscribableService = Awaited<ReturnType<typeof deploySubscribableService>>

describe("SubscribableService", { concurrency: false }, function () {
	let subscribableService: SubscribableService

	beforeEach(async function () {
		subscribableService = await deploySubscribableService()
	})

	it("Should return subscription price", async function () {
		const wei = parseEther(subscriptionPrice.toString())
		assert.equal(await subscribableService.read.subscriptionPrice(), wei)
	})

	it("Should change subscriptionPrice", async function () {
		const newPrice = subscriptionPrice * 2
		const wei = parseEther(newPrice.toString())
		await subscribableService.write.changePrice([wei])
		assert.equal(await subscribableService.read.subscriptionPrice(), wei)
	})

	it("Should revert with AddressAlreadySubscribed", async function () {
		const price = await subscribableService.read.subscriptionPrice()
		await subscribableService.write.subscribe([subscribableService.address], { value: price })
		await viem.assertions.revertWithCustomError(
			subscribableService.write.subscribe([subscribableService.address], { value: price }),
			subscribableService,
			"AddressAlreadySubscribed",
		)
	})

	it("Should revert with CallerNotSubscribed", async function () {
		await viem.assertions.revertWithCustomError(
			subscribableService.read.subscribableServiceFunction(),
			subscribableService,
			"CallerNotSubscribed",
		)
	})

	it("Should revert with InvalidSubscriptionPrice", async function () {
		const price = await subscribableService.read.subscriptionPrice()
		await viem.assertions.revertWithCustomError(
			subscribableService.write.subscribe([subscribableService.address], { value: (price as bigint) - 1n }),
			subscribableService,
			"InvalidSubscriptionPrice",
		)
	})

	it("Should return not subscribed", async function () {
		assert.equal(await subscribableService.read.isSubscribed([subscribableService.address]), false)
	})

	it("Should return subscribed", async function () {
		const price = await subscribableService.read.subscriptionPrice()
		await subscribableService.write.subscribe([subscribableService.address], { value: price })
		assert.equal(await subscribableService.read.isSubscribed([subscribableService.address]), true)
	})

	it("Should return correct collected fees", async function () {
		assert.equal(await subscribableService.read.collectedFees(), 0n)
		const price = await subscribableService.read.subscriptionPrice()
		await subscribableService.write.subscribe([subscribableService.address], { value: price })
		assert.equal(await subscribableService.read.collectedFees(), price)
	})

	it("Should withdraw all fees", async function () {
		const price = await subscribableService.read.subscriptionPrice()
		await subscribableService.write.subscribe([subscribableService.address], { value: price })
		const ownerAddress = await deployerAddress()
		const publicClient = await viem.getPublicClient()
		const balance = await publicClient.getBalance({ address: ownerAddress })
		await subscribableService.write.withdraw()
		const updatedBalance = await publicClient.getBalance({ address: ownerAddress })
		// The subscription fee the owner receives is larger than the gas paid to withdraw it.
		assert.equal(updatedBalance > balance, true)
		assert.equal(await subscribableService.read.collectedFees(), 0n)
	})

	it("Should return correct subscribers", async function () {
		assert.equal(((await subscribableService.read.currentSubscribers()) as Address[]).length, 0)
		const price = await subscribableService.read.subscriptionPrice()
		await subscribableService.write.subscribe([subscribableService.address], { value: price })
		const subscribers = (await subscribableService.read.currentSubscribers()) as Address[]
		assert.notEqual(subscribers.length, 0)
		assert.equal(getAddress(subscribers[0]!), getAddress(subscribableService.address))
	})

	it("Should succeed with subscribable service call", async function () {
		const price = await subscribableService.read.subscriptionPrice()
		await subscribableService.write.subscribe([await deployerAddress()], { value: price })
		assert.equal(await subscribableService.read.subscribableServiceFunction(), true)
	})

	it("Should fail with OnlyOwner", async function () {
		await sendEth(1, zeroAddress)
		const impersonatedSigner = await impersonate(zeroAddress)
		const caller = getAddress(impersonatedSigner.account.address)
		await viem.assertions.revertWithCustomErrorWithArgs(
			subscribableService.write.changePrice([500n], { account: impersonatedSigner.account }),
			subscribableService,
			"OwnableUnauthorizedAccount",
			[caller],
		)
		await viem.assertions.revertWithCustomErrorWithArgs(
			(
				subscribableService.write.withdraw as (options: {
					account: typeof impersonatedSigner.account
				}) => Promise<unknown>
			)({ account: impersonatedSigner.account }),
			subscribableService,
			"OwnableUnauthorizedAccount",
			[caller],
		)
	})

	async function impersonate(account: Address) {
		await networkHelpers.impersonateAccount(account)
		const wallet = await viem.getWalletClient(account)
		if (wallet.account === undefined) throw new Error("Impersonated wallet has no account")
		return wallet
	}

	async function deployerAddress(): Promise<Address> {
		const [owner] = await viem.getWalletClients()
		if (owner?.account === undefined) throw new Error("Hardhat network did not provide an account")
		return getAddress(owner.account.address)
	}

	async function sendEth(ether: number, to: Address) {
		const [sender] = await viem.getWalletClients()
		if (sender?.account === undefined) throw new Error("Hardhat network did not provide an account")
		return sender.sendTransaction({ to, value: parseEther(ether.toString()) })
	}
})
