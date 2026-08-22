// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {Script, console} from "forge-std/Script.sol";
import {OjaFactory} from "../src/OjaFactory.sol";
import {OjaPoolManager} from "../src/OjaPoolManager.sol";
import {MockUniswapV3Factory, MockNonfungiblePositionManager} from "../src/mocks/MockUniswapV3.sol";

contract DeployScript is Script {
    function run() external {
        uint256 deployerKey = vm.envUint("PRIVATE_KEY");
        address deployerAddr = vm.addr(deployerKey);
        address keeperWallet = vm.envAddress("KEEPER_WALLET");

        address uniV3Factory = vm.envOr("UNISWAP_V3_FACTORY", address(0));
        address positionManager = vm.envOr("UNISWAP_POSITION_MANAGER", address(0));

        vm.startBroadcast(deployerKey);

        if (uniV3Factory == address(0) || positionManager == address(0)) {
            MockUniswapV3Factory mockFactory = new MockUniswapV3Factory();
            MockNonfungiblePositionManager mockNpm = new MockNonfungiblePositionManager();
            uniV3Factory = address(mockFactory);
            positionManager = address(mockNpm);
            console.log("MockUniswapV3Factory:", uniV3Factory);
            console.log("MockPositionManager:", positionManager);
        }

        OjaFactory factory = new OjaFactory(uniV3Factory, positionManager, deployerAddr);

        OjaPoolManager poolManager = new OjaPoolManager(address(factory), positionManager);

        factory.setPoolManager(address(poolManager));
        factory.setKeeper(keeperWallet);

        vm.stopBroadcast();

        console.log("OjaFactory:    ", address(factory));
        console.log("OjaPoolManager:", address(poolManager));
        console.log("MockUSDC:      ", factory.mockUSDC());
        console.log("Admin (USDC treasury):", deployerAddr);
        console.log("Keeper wallet: ", keeperWallet);
        console.log("UniswapV3Factory:", uniV3Factory);
        console.log("PositionManager:", positionManager);
    }
}
