// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {Test} from "forge-std/Test.sol";
import {OjaFactory} from "../src/OjaFactory.sol";
import {OjaPoolManager} from "../src/OjaPoolManager.sol";
import {OjaToken} from "../src/OjaToken.sol";
import {MockUSDC} from "../src/MockUSDC.sol";
import {MockUniswapV3Factory, MockNonfungiblePositionManager, MockUniswapV3Pool} from "../src/mocks/MockUniswapV3.sol";
import {IUniswapV3Pool} from "../src/interfaces/IUniswapV3Pool.sol";

contract OjaFactoryTest is Test {
    OjaFactory internal factory;
    OjaPoolManager internal poolManager;
    MockUniswapV3Factory internal uniFactory;
    MockNonfungiblePositionManager internal npm;

    address internal admin = makeAddr("admin");
    address internal keeper = makeAddr("keeper");
    address internal alice = makeAddr("alice");

    uint256 internal constant USDC_SUPPLY = 1_000_000_000 * 10 ** 6;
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
        vm.stopPrank();
    }

    function _launchOmtn() internal returns (address token, address pool) {
        vm.prank(admin);
        (token, pool) = factory.launchAsset("MTN Nigeria Stock", "oMTN", "NGN", OMTN_SUPPLY, USDC_SEED, 500, 0, -10, 10);
    }

    function test_constructorDeploysMockUSDC() public view {
        assertTrue(factory.mockUSDC() != address(0));
        assertEq(MockUSDC(factory.mockUSDC()).balanceOf(admin), USDC_SUPPLY);
    }

    function test_constructorMintsFullSupplyToAdmin() public view {
        assertEq(MockUSDC(factory.mockUSDC()).balanceOf(admin), 1_000_000_000 * 10 ** 6);
        assertEq(MockUSDC(factory.mockUSDC()).decimals(), 6);
    }

    function test_launchAssetDeploysToken() public {
        (address token,) = _launchOmtn();
        assertTrue(token != address(0));
        assertEq(OjaToken(token).currency(), "NGN");
        assertEq(OjaToken(token).symbol(), "oMTN");
    }

    function test_launchAssetCreatesPool() public {
        (, address pool) = _launchOmtn();
        assertTrue(pool != address(0));
        (uint160 sqrtPriceX96,,,,,,) = IUniswapV3Pool(pool).slot0();
        assertTrue(sqrtPriceX96 != 0);
    }

    function test_onlyAdminCanLaunch() public {
        vm.prank(alice);
        vm.expectRevert("Oja: not admin");
        factory.launchAsset("MTN Nigeria Stock", "oMTN", "NGN", OMTN_SUPPLY, USDC_SEED, 500, 0, -10, 10);
    }

    function test_tokenSymbolRegistered() public {
        (address token,) = _launchOmtn();
        assertEq(factory.tokenBySymbol("oMTN"), token);
        assertEq(factory.allTokensLength(), 1);
        assertEq(factory.allTokens(0), token);
    }

    function test_tokenOrdering() public {
        (address token, address pool) = _launchOmtn();
        address t0 = MockUniswapV3Pool(pool).token0();
        address t1 = MockUniswapV3Pool(pool).token1();
        assertTrue(t0 < t1);
        assertTrue(t0 == token || t1 == token);
        assertTrue(t0 == factory.mockUSDC() || t1 == factory.mockUSDC());
    }

    function test_sendUSDC_transfersCorrectAmount() public {
        uint256 beforeAdmin = MockUSDC(factory.mockUSDC()).balanceOf(admin);
        vm.prank(admin);
        factory.sendUSDC(alice, 500e6);
        assertEq(MockUSDC(factory.mockUSDC()).balanceOf(alice), 500e6);
        assertEq(MockUSDC(factory.mockUSDC()).balanceOf(admin), beforeAdmin - 500e6);
    }

    function test_sendUSDC_onlyAdmin() public {
        vm.prank(alice);
        vm.expectRevert("Oja: not admin");
        factory.sendUSDC(alice, 500e6);
    }

    function test_sendToken_transfersOjaToken() public {
        (address token,) = _launchOmtn();
        uint256 factoryBal = OjaToken(token).balanceOf(address(factory));
        assertTrue(factoryBal >= 1000 ether);

        vm.prank(admin);
        factory.sendToken(token, alice, 1000 ether);
        assertEq(OjaToken(token).balanceOf(alice), 1000 ether);
    }

    function test_sendToken_onlyAdmin() public {
        (address token,) = _launchOmtn();
        vm.prank(alice);
        vm.expectRevert("Oja: not admin");
        factory.sendToken(token, alice, 1 ether);
    }

    function test_sendToken_revertsForUnknownToken() public {
        vm.prank(admin);
        vm.expectRevert("Oja: unknown token");
        factory.sendToken(alice, alice, 1 ether);
    }

    function test_duplicateSymbolReverts() public {
        _launchOmtn();
        vm.prank(admin);
        vm.expectRevert("Oja: symbol taken");
        factory.launchAsset("MTN Nigeria Stock", "oMTN", "NGN", OMTN_SUPPLY, USDC_SEED, 500, 0, -10, 10);
    }

    function test_mintAndBurnAsset() public {
        (address token,) = _launchOmtn();
        vm.prank(admin);
        factory.mintAsset(token, alice, 25 ether);
        assertEq(OjaToken(token).balanceOf(alice), 25 ether);

        vm.prank(admin);
        factory.burnAsset(token, alice, 5 ether);
        assertEq(OjaToken(token).balanceOf(alice), 20 ether);
    }

    function test_swapUsdcForTokens() public {
        (address token,) = _launchOmtn();
        vm.startPrank(admin);
        factory.sendUSDC(alice, 1_000 * 10 ** 6);
        vm.stopPrank();

        vm.startPrank(alice);
        MockUSDC(factory.mockUSDC()).approve(address(factory), 100 * 10 ** 6);
        factory.swapExactUSDCForTokens(token, 100 * 10 ** 6, alice);
        vm.stopPrank();

        assertEq(OjaToken(token).balanceOf(alice), 100 ether);
        assertEq(MockUSDC(factory.mockUSDC()).balanceOf(alice), 900 * 10 ** 6);
    }

    function test_buyFor_debitsInvestorUsdc() public {
        (address token,) = _launchOmtn();
        MockUSDC usdc = MockUSDC(factory.mockUSDC());
        uint256 adminBefore = usdc.balanceOf(admin);

        vm.prank(admin);
        factory.sendUSDC(alice, 1_000 * 10 ** 6);

        vm.prank(alice);
        usdc.approve(address(factory), 100 * 10 ** 6);

        vm.prank(admin);
        factory.buyFor(token, 100 * 10 ** 6, alice);

        assertEq(usdc.balanceOf(alice), 900 * 10 ** 6);
        assertEq(OjaToken(token).balanceOf(alice), 100 ether);
        // Admin USDC does not pay for the investor's fill (beyond the earlier sendUSDC).
        assertEq(usdc.balanceOf(admin), adminBefore - 1_000 * 10 ** 6);
    }

    function test_buyFor_onlyAdmin() public {
        (address token,) = _launchOmtn();
        vm.prank(alice);
        vm.expectRevert("Oja: not admin");
        factory.buyFor(token, 100 * 10 ** 6, alice);
    }

    function test_adminSelfSwapDoesNotGiftTokens() public {
        (address token,) = _launchOmtn();
        MockUSDC usdc = MockUSDC(factory.mockUSDC());
        vm.prank(admin);
        factory.sendUSDC(alice, 1_000 * 10 ** 6);

        uint256 aliceUsdcBefore = usdc.balanceOf(alice);
        uint256 adminUsdcBefore = usdc.balanceOf(admin);

        vm.startPrank(admin);
        usdc.approve(address(factory), 50 * 10 ** 6);
        factory.swapExactUSDCForTokens(token, 50 * 10 ** 6, alice);
        vm.stopPrank();

        // Current self-swap still bills msg.sender (admin). buyFor is the relay path.
        assertEq(usdc.balanceOf(alice), aliceUsdcBefore);
        assertEq(usdc.balanceOf(admin), adminUsdcBefore - 50 * 10 ** 6);
        assertEq(OjaToken(token).balanceOf(alice), 50 ether);
    }
}
