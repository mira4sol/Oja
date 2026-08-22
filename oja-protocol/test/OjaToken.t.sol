// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {Test} from "forge-std/Test.sol";
import {OjaToken} from "../src/OjaToken.sol";

contract MockAdminFactory {
    address public admin;

    constructor(address _admin) {
        admin = _admin;
    }

    function isAdmin(address account) external view returns (bool) {
        return account == admin;
    }
}

contract OjaTokenTest is Test {
    OjaToken internal token;
    MockAdminFactory internal factory;
    address internal admin = makeAddr("admin");
    address internal alice = makeAddr("alice");
    address internal bob = makeAddr("bob");

    function setUp() public {
        factory = new MockAdminFactory(admin);
        token = new OjaToken("MTN Nigeria Stock", "oMTN", "NGN", 1_000_000 ether, address(factory));
        token.transfer(alice, 1_000 ether);
    }

    function test_blacklistedCannotReceive() public {
        vm.prank(admin);
        token.blacklist(bob);

        vm.prank(alice);
        vm.expectRevert("Oja: recipient is blacklisted");
        token.transfer(bob, 1 ether);
    }

    function test_nonBlacklistedCanBuy() public {
        vm.prank(alice);
        token.transfer(bob, 10 ether);
        assertEq(token.balanceOf(bob), 10 ether);
    }

    function test_onlyAdminCanBlacklist() public {
        vm.prank(alice);
        vm.expectRevert("Oja: not admin");
        token.blacklist(bob);
    }

    function test_removeBlacklistRestoresAccess() public {
        vm.prank(admin);
        token.blacklist(bob);

        vm.prank(admin);
        token.removeBlacklist(bob);

        vm.prank(alice);
        token.transfer(bob, 1 ether);
        assertEq(token.balanceOf(bob), 1 ether);
    }

    function test_currencyStoredCorrectly() public view {
        assertEq(token.currency(), "NGN");
        assertEq(token.assetName(), "MTN Nigeria Stock");
        assertEq(token.symbol(), "oMTN");
    }

    function test_usdCurrencyStoredCorrectly() public {
        OjaToken usdToken = new OjaToken("Zenith Bank", "oZENITH", "USD", 100 ether, address(factory));
        assertEq(usdToken.currency(), "USD");
    }

    function test_rejectsBadCurrency() public {
        vm.expectRevert("Oja: bad currency");
        new OjaToken("Bad", "BAD", "EUR", 1 ether, address(factory));
    }

    function test_adminCanMintAndBurn() public {
        vm.prank(admin);
        token.mint(bob, 50 ether);
        assertEq(token.balanceOf(bob), 50 ether);

        vm.prank(admin);
        token.burn(bob, 20 ether);
        assertEq(token.balanceOf(bob), 30 ether);
    }

    function test_onlyAdminCanMint() public {
        vm.prank(alice);
        vm.expectRevert("Oja: not admin");
        token.mint(alice, 1 ether);
    }
}
