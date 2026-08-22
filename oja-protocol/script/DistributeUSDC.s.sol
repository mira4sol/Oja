// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {Script, console} from "forge-std/Script.sol";
import {OjaFactory} from "../src/OjaFactory.sol";

contract DistributeUSDCScript is Script {
    function run() external {
        uint256 adminKey = vm.envUint("PRIVATE_KEY");
        address factoryAddr = vm.envAddress("OJA_FACTORY_ADDRESS");
        address recipient = vm.envAddress("RECIPIENT");
        uint256 amount = vm.envUint("AMOUNT");

        vm.startBroadcast(adminKey);
        OjaFactory(factoryAddr).sendUSDC(recipient, amount);
        vm.stopBroadcast();

        console.log("Sent", amount, "raw USDC to", recipient);
    }
}
