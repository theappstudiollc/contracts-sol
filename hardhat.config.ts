import hardhatToolboxViem from "@nomicfoundation/hardhat-toolbox-viem"
import { defineConfig } from "hardhat/config"

// solc 0.8.12 does not accept the osaka hardfork. Leave evmVersion unset.
const config = defineConfig({
	plugins: [hardhatToolboxViem],
	solidity: {
		compilers: [
			{
				version: "0.8.12",
				settings: {
					optimizer: { enabled: true },
				},
			},
		],
	},
})

export default config
