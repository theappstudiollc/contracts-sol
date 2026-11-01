import hardhatNetworkHelpers from "@nomicfoundation/hardhat-network-helpers"
import hardhatNodeTestRunner from "@nomicfoundation/hardhat-node-test-runner"
import hardhatViem from "@nomicfoundation/hardhat-viem"
import hardhatViemAssertions from "@nomicfoundation/hardhat-viem-assertions"
import { defineConfig } from "hardhat/config"

const config = defineConfig({
	plugins: [hardhatNodeTestRunner, hardhatViem, hardhatViemAssertions, hardhatNetworkHelpers],
	solidity: {
		compilers: [
			{
				version: "0.8.38",
				settings: {
					optimizer: { enabled: true },
					evmVersion: "osaka",
				},
			},
		],
	},
})

export default config
