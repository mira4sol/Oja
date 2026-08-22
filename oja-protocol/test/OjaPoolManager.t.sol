// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {Test} from "forge-std/Test.sol";
import {IERC20} from "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import {OjaFactory} from "../src/OjaFactory.sol";
import {OjaPoolManager} from "../src/OjaPoolManager.sol";
import {OjaToken} from "../src/OjaToken.sol";
import {MockUSDC} from "../src/MockUSDC.sol";
import {MockUniswapV3Factory, MockNonfungiblePositionManager} from "../src/mocks/MockUniswapV3.sol";

contract OjaPoolManagerTest is Test {
    OjaFactory internal factory;
    OjaPoolManager internal poolManager;
    MockUniswapV3Factory internal uniFactory;
    MockNonfungiblePositionManager internal npm;

    address internal admin = makeAddr("admin");
    address internal keeper = makeAddr("keeper");
    address internal alice = makeAddr("alice");

    address internal token;
    address internal pool;

    uint256 internal constant OMTN_SUPPLY = 1_000_000 ether;
    uint256 internal constant USDC_SEED = 100_000 * 10 ** 6;

    function setUp() public {
        uniFactory = new MockUniswapV3Factory();
        npm = new MockNonfungiblePositionManager();

        vm.prank(admin);
        factory = new OjaFactory(address(uniFactory), address(npm), admin);

        vm.prank(admin);
        poolManager = new OjaPoolManager(address(factory), address(npm));

        vm.startPrank(admin);
        factory.setPoolManager(address(poolManager));
        factory.setKeeper(keeper);
        (token, pool) = factory.launchAsset("MTN Nigeria Stock", "oMTN", "NGN", OMTN_SUPPLY, USDC_SEED, 500, 0, -10, 10);
        vm.stopPrank();
    }

    function test_onlyKeeperOrAdminCanRebalance() public {
        vm.prank(alice);
        vm.expectRevert("Oja: unauthorized");
        poolManager.rebalancePool(token, -20, 20, 0, 0);
    }

    function test_rebalanceUpdatesTickRange() public {
        uint256 oldId = poolManager.tokenToPositionId(token);

        vm.prank(keeper);
        poolManager.rebalancePool(token, -20, 20, 0, 0);

        uint256 newId = poolManager.tokenToPositionId(token);
        assertTrue(newId != 0);
        assertTrue(newId != oldId);

        (,,,,, int24 tickLower, int24 tickUpper,,,,,) = npm.positions(newId);
        assertEq(tickLower, -20);
        assertEq(tickUpper, 20);
    }

    function test_adminCanRebalance() public {
        vm.prank(admin);
        poolManager.rebalancePool(token, -30, 30, 0, 0);
        (,,,,, int24 tickLower, int24 tickUpper,,,,,) = npm.positions(poolManager.tokenToPositionId(token));
        assertEq(tickLower, -30);
        assertEq(tickUpper, 30);
    }

    function test_addLiquidityIncreasesPosition() public {
        uint256 tokenId = poolManager.tokenToPositionId(token);
        (,,,,,,, uint128 liqBefore,,,,) = npm.positions(tokenId);

        (,, address token0, address token1,,,,,,,,) = npm.positions(tokenId);

        vm.startPrank(admin);
        factory.sendUSDC(admin, 1_000 * 10 ** 6);
        if (OjaToken(token).balanceOf(admin) == 0) {
            factory.sendToken(token, admin, 1_000 ether);
        }
        IERC20(token0).approve(address(poolManager), type(uint256).max);
        IERC20(token1).approve(address(poolManager), type(uint256).max);

        uint256 add0 = IERC20(token0).balanceOf(admin) / 10;
        uint256 add1 = IERC20(token1).balanceOf(admin) / 10;
        if (add0 == 0) add0 = 0;
        if (add1 == 0) add1 = 0;
        // Ensure both sides have inventory: factory leftovers + USDC treasury.
        if (token0 == factory.mockUSDC()) {
            add0 = 1_000 * 10 ** 6;
        } else {
            if (IERC20(token0).balanceOf(admin) < 100 ether) {
                factory.sendToken(token0, admin, 100 ether);
            }
            add0 = 100 ether;
        }
        if (token1 == factory.mockUSDC()) {
            add1 = 1_000 * 10 ** 6;
        } else {
            if (IERC20(token1).balanceOf(admin) < 100 ether) {
                factory.sendToken(token1, admin, 100 ether);
            }
            add1 = 100 ether;
        }

        poolManager.addLiquidity(token, add0, add1);
        vm.stopPrank();

        (,,,,,,, uint128 liqAfter,,,,) = npm.positions(tokenId);
        assertTrue(liqAfter > liqBefore);
    }

    function test_removeLiquidityDecreasesPosition() public {
        uint256 tokenId = poolManager.tokenToPositionId(token);
        (,,,,,,, uint128 liqBefore,,,,) = npm.positions(tokenId);
        require(liqBefore > 1, "setup liquidity");

        uint128 removeAmt = liqBefore / 2;
        vm.prank(keeper);
        poolManager.removeLiquidity(token, removeAmt);

        (,,,,,,, uint128 liqAfter,,,,) = npm.positions(tokenId);
        assertEq(liqAfter, liqBefore - removeAmt);
    }

    function test_collectFeesTransfersToManager() public {
        uint256 tokenId = poolManager.tokenToPositionId(token);
        (,,,,,,, uint128 liq,,,,) = npm.positions(tokenId);

        vm.prank(keeper);
        poolManager.removeLiquidity(token, liq / 4);

        uint256 usdcBefore = MockUSDC(factory.mockUSDC()).balanceOf(address(poolManager));
        uint256 tokenBefore = OjaToken(token).balanceOf(address(poolManager));

        vm.prank(keeper);
        poolManager.collectFees(token);

        uint256 usdcAfter = MockUSDC(factory.mockUSDC()).balanceOf(address(poolManager));
        uint256 tokenAfter = OjaToken(token).balanceOf(address(poolManager));
        assertTrue(usdcAfter > usdcBefore || tokenAfter > tokenBefore);
    }
}
