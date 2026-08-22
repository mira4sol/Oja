// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {Test} from "forge-std/Test.sol";
import {OjaFactory} from "../src/OjaFactory.sol";
import {OjaPoolManager} from "../src/OjaPoolManager.sol";
import {OjaToken} from "../src/OjaToken.sol";
import {MockUniswapV3Factory, MockNonfungiblePositionManager} from "../src/mocks/MockUniswapV3.sol";

contract OjaRolesTest is Test {
    OjaFactory internal factory;
    OjaPoolManager internal poolManager;

    address internal root = makeAddr("root");
    address internal privyAdmin = makeAddr("privyAdmin");
    address internal keeperA = makeAddr("keeperA");
    address internal keeperB = makeAddr("keeperB");
    address internal outsider = makeAddr("outsider");

    function setUp() public {
        MockUniswapV3Factory uniFactory = new MockUniswapV3Factory();
        MockNonfungiblePositionManager npm = new MockNonfungiblePositionManager();

        vm.prank(root);
        factory = new OjaFactory(address(uniFactory), address(npm), root);

        vm.prank(root);
        poolManager = new OjaPoolManager(address(factory), address(npm));

        vm.prank(root);
        factory.setPoolManager(address(poolManager));
    }

    function test_constructorGrantsFirstAdmin() public view {
        assertTrue(factory.isAdmin(root));
        assertEq(factory.admin(), root);
        assertEq(factory.adminCount(), 1);
        address[] memory admins = factory.getAdmins();
        assertEq(admins.length, 1);
        assertEq(admins[0], root);
    }

    function test_addAndRemoveAdmin() public {
        vm.prank(root);
        factory.addAdmin(privyAdmin);

        assertTrue(factory.isAdmin(privyAdmin));
        assertEq(factory.adminCount(), 2);

        vm.prank(privyAdmin);
        factory.removeAdmin(root);
        assertFalse(factory.isAdmin(root));
        assertEq(factory.admin(), privyAdmin);
        assertEq(factory.adminCount(), 1);
    }

    function test_cannotRemoveLastAdmin() public {
        vm.prank(root);
        vm.expectRevert("Oja: last admin");
        factory.removeAdmin(root);
    }

    function test_onlyAdminCanAddAdmin() public {
        vm.prank(outsider);
        vm.expectRevert("Oja: not admin");
        factory.addAdmin(privyAdmin);
    }

    function test_addedAdminCanLaunchAndBlacklist() public {
        vm.prank(root);
        factory.addAdmin(privyAdmin);

        vm.prank(privyAdmin);
        (address token,) =
            factory.launchAsset("MTN Nigeria Stock", "oMTN", "NGN", 1_000_000 ether, 100_000 * 10 ** 6, 500, 0, -10, 10);

        vm.prank(privyAdmin);
        OjaToken(token).blacklist(outsider);
        assertTrue(OjaToken(token).blacklisted(outsider));
    }

    function test_addAndRemoveKeepers() public {
        vm.startPrank(root);
        factory.addKeeper(keeperA);
        factory.addKeeper(keeperB);
        vm.stopPrank();

        assertTrue(factory.isKeeper(keeperA));
        assertTrue(factory.isKeeper(keeperB));
        assertEq(factory.keeperCount(), 2);
        assertEq(factory.keeper(), keeperA);

        vm.prank(root);
        factory.removeKeeper(keeperA);
        assertFalse(factory.isKeeper(keeperA));
        assertTrue(factory.isKeeper(keeperB));
        assertEq(factory.keeper(), keeperB);
    }

    function test_secondKeeperCanRebalance() public {
        vm.startPrank(root);
        factory.addKeeper(keeperA);
        factory.addKeeper(keeperB);
        (address token,) =
            factory.launchAsset("MTN Nigeria Stock", "oMTN", "NGN", 1_000_000 ether, 100_000 * 10 ** 6, 500, 0, -10, 10);
        vm.stopPrank();

        vm.prank(keeperB);
        poolManager.rebalancePool(token, -20, 20, 0, 0);
        assertTrue(poolManager.tokenToPositionId(token) != 0);
    }

    function test_removedKeeperCannotRebalance() public {
        vm.startPrank(root);
        factory.addKeeper(keeperA);
        (address token,) =
            factory.launchAsset("MTN Nigeria Stock", "oMTN", "NGN", 1_000_000 ether, 100_000 * 10 ** 6, 500, 0, -10, 10);
        factory.removeKeeper(keeperA);
        vm.stopPrank();

        vm.prank(keeperA);
        vm.expectRevert("Oja: unauthorized");
        poolManager.rebalancePool(token, -20, 20, 0, 0);
    }

    function test_duplicateAddReverts() public {
        vm.prank(root);
        vm.expectRevert("Oja: already admin");
        factory.addAdmin(root);
    }
}
