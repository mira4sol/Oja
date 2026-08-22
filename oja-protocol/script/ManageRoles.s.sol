// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {Script, console} from "forge-std/Script.sol";
import {OjaFactory} from "../src/OjaFactory.sol";

/// @notice Add or remove an admin / keeper.
/// Env:
///   PRIVATE_KEY            existing admin key
///   OJA_FACTORY_ADDRESS
///   ROLE                   "admin" | "keeper"
///   ACTION                 "add" | "remove"
///   ACCOUNT                wallet to grant or revoke (Privy embedded wallet, keeper bot, …)
contract ManageRolesScript is Script {
    function run() external {
        uint256 adminKey = vm.envUint("PRIVATE_KEY");
        OjaFactory factory = OjaFactory(vm.envAddress("OJA_FACTORY_ADDRESS"));
        string memory role = vm.envString("ROLE");
        string memory action = vm.envString("ACTION");
        address account = vm.envAddress("ACCOUNT");

        bytes32 roleHash = keccak256(bytes(role));
        bytes32 actionHash = keccak256(bytes(action));
        bool isAdminRole = roleHash == keccak256("admin");
        bool isKeeperRole = roleHash == keccak256("keeper");
        require(isAdminRole || isKeeperRole, "ROLE must be admin or keeper");

        vm.startBroadcast(adminKey);
        if (actionHash == keccak256("add")) {
            if (isAdminRole) factory.addAdmin(account);
            else factory.addKeeper(account);
        } else if (actionHash == keccak256("remove")) {
            if (isAdminRole) factory.removeAdmin(account);
            else factory.removeKeeper(account);
        } else {
            revert("ACTION must be add or remove");
        }
        vm.stopBroadcast();

        console.log("role", role);
        console.log("action", action);
        console.log("account", account);
        console.log("isAdmin", factory.isAdmin(account));
        console.log("isKeeper", factory.isKeeper(account));
        console.log("adminCount", factory.adminCount());
        console.log("keeperCount", factory.keeperCount());
    }
}
