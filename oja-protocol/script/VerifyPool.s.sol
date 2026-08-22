// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {Script, console} from "forge-std/Script.sol";
import {OjaFactory} from "../src/OjaFactory.sol";
import {OjaPoolManager} from "../src/OjaPoolManager.sol";
import {OjaToken} from "../src/OjaToken.sol";
import {MockUSDC} from "../src/MockUSDC.sol";
import {IUniswapV3Pool} from "../src/interfaces/IUniswapV3Pool.sol";
import {INonfungiblePositionManager} from "../src/interfaces/INonfungiblePositionManager.sol";

contract VerifyPoolScript is Script {
    function run() external view {
        address factoryAddr = vm.envAddress("OJA_FACTORY_ADDRESS");
        string memory symbol = vm.envOr("ASSET_SYMBOL", string("oMTN"));

        OjaFactory factory = OjaFactory(factoryAddr);
        address token = factory.tokenBySymbol(symbol);
        require(token != address(0), "token not launched");

        address pool = factory.tokenToPool(token);
        OjaPoolManager manager = OjaPoolManager(factory.poolManager());
        uint256 tokenId = manager.tokenToPositionId(token);

        console.log("Factory", factoryAddr);
        console.log("Admin", factory.admin());
        console.log("Keeper", factory.keeper());
        console.log("MockUSDC", factory.mockUSDC());
        console.log("USDC admin balance", MockUSDC(factory.mockUSDC()).balanceOf(factory.admin()));
        console.log("Token", token);
        console.log("Symbol", OjaToken(token).symbol());
        console.log("Currency", OjaToken(token).currency());
        console.log("Pool", pool);

        (uint160 sqrtPriceX96, int24 tick,,,,,) = IUniswapV3Pool(pool).slot0();
        console.log("sqrtPriceX96", sqrtPriceX96);
        console.logInt(tick);
        console.log("token0", IUniswapV3Pool(pool).token0());
        console.log("token1", IUniswapV3Pool(pool).token1());
        console.log("Position NFT", tokenId);

        if (tokenId != 0) {
            (,,,,,,, uint128 liquidity,,,,) = INonfungiblePositionManager(factory.positionManager()).positions(tokenId);
            console.log("Position liquidity", liquidity);
        }
    }
}
