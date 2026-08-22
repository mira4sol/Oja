// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {Script, console} from "forge-std/Script.sol";
import {OjaFactory} from "../src/OjaFactory.sol";

contract GrantAndFundScript is Script {
    function run() external {
        uint256 adminKey = vm.envUint("PRIVATE_KEY");
        OjaFactory factory = OjaFactory(vm.envAddress("OJA_FACTORY_ADDRESS"));
        address account = vm.envAddress("ACCOUNT");
        string memory role = vm.envString("ROLE");
        uint256 usdcAmount = vm.envUint("USDC_AMOUNT");

        vm.startBroadcast(adminKey);
        if (keccak256(bytes(role)) == keccak256("admin")) {
            if (!factory.isAdmin(account)) factory.addAdmin(account);
        } else if (keccak256(bytes(role)) == keccak256("keeper")) {
            if (!factory.isKeeper(account)) factory.addKeeper(account);
        } else {
            revert("ROLE must be admin or keeper");
        }
        if (usdcAmount > 0) {
            factory.sendUSDC(account, usdcAmount);
        }
        vm.stopBroadcast();

        console.log("account", account);
        console.log("isAdmin", factory.isAdmin(account));
        console.log("isKeeper", factory.isKeeper(account));
        console.log("usdc sent (raw 6 dec)", usdcAmount);
    }
}
