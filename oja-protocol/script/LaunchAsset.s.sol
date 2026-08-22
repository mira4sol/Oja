// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {Script, console} from "forge-std/Script.sol";
import {OjaFactory} from "../src/OjaFactory.sol";

contract LaunchAssetScript is Script {
    function run() external {
        uint256 adminKey = vm.envUint("PRIVATE_KEY");
        address factoryAddr = vm.envAddress("OJA_FACTORY_ADDRESS");
        OjaFactory factory = OjaFactory(factoryAddr);

        string memory assetName = vm.envOr("ASSET_NAME", string("MTN Nigeria Stock"));
        string memory assetSymbol = vm.envOr("ASSET_SYMBOL", string("oMTN"));
        string memory currency = vm.envOr("ASSET_CURRENCY", string("NGN"));
        uint256 initialSupply = vm.envOr("ASSET_SUPPLY", uint256(1_000_000 * 1e18));
        uint256 usdcSeed = vm.envOr("USDC_SEED", uint256(100_000 * 10 ** 6));

        vm.startBroadcast(adminKey);

        (address token, address pool) = factory.launchAsset(
            assetName,
            assetSymbol,
            currency,
            initialSupply,
            usdcSeed,
            500,
            0, // factory computes decimal-adjusted 1:1 sqrtPriceX96
            -10,
            10
        );

        vm.stopBroadcast();

        console.log("token:", token);
        console.log("pool: ", pool);
        console.log("symbol:", assetSymbol);
        console.log("currency:", currency);
    }
}
