// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {IERC20} from "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import {SafeERC20} from "@openzeppelin/contracts/token/ERC20/utils/SafeERC20.sol";
import {ReentrancyGuard} from "@openzeppelin/contracts/utils/ReentrancyGuard.sol";
import {IOjaFactory} from "./interfaces/IOjaFactory.sol";
import {INonfungiblePositionManager} from "./interfaces/INonfungiblePositionManager.sol";

contract OjaPoolManager is ReentrancyGuard {
    using SafeERC20 for IERC20;

    address public factory;
    address public positionManager;

    mapping(address => address) public tokenToPool;
    mapping(address => uint256) public tokenToPositionId;

    modifier onlyFactory() {
        require(msg.sender == factory, "Oja: not factory");
        _;
    }

    modifier onlyKeeperOrAdmin() {
        require(
            IOjaFactory(factory).isAdmin(msg.sender) || IOjaFactory(factory).isKeeper(msg.sender), "Oja: unauthorized"
        );
        _;
    }

    constructor(address _factory, address _positionManager) {
        require(_factory != address(0) && _positionManager != address(0), "Oja: zero addr");
        factory = _factory;
        positionManager = _positionManager;
    }

    function admin() public view returns (address) {
        return IOjaFactory(factory).admin();
    }

    function keeper() public view returns (address) {
        return IOjaFactory(factory).keeper();
    }

    function isAdmin(address account) public view returns (bool) {
        return IOjaFactory(factory).isAdmin(account);
    }

    function isKeeper(address account) public view returns (bool) {
        return IOjaFactory(factory).isKeeper(account);
    }

    function registerPosition(address token, address pool, uint256 tokenId) external onlyFactory {
        require(token != address(0) && pool != address(0) && tokenId != 0, "Oja: bad position");
        tokenToPool[token] = pool;
        tokenToPositionId[token] = tokenId;
    }

    function rebalancePool(
        address token,
        int24 newTickLower,
        int24 newTickUpper,
        uint256 amount0Desired,
        uint256 amount1Desired
    ) external onlyKeeperOrAdmin nonReentrant {
        require(newTickLower < newTickUpper, "Oja: bad ticks");
        uint256 tokenId = tokenToPositionId[token];
        require(tokenId != 0, "Oja: unknown token");

        (address token0, address token1, uint24 fee) = _unwindPosition(tokenId);
        uint256 newTokenId =
            _mintPosition(token0, token1, fee, newTickLower, newTickUpper, amount0Desired, amount1Desired);
        tokenToPositionId[token] = newTokenId;
        emit PoolRebalanced(token, newTokenId, newTickLower, newTickUpper);
    }

    function _unwindPosition(uint256 tokenId) internal returns (address token0, address token1, uint24 fee) {
        uint128 liquidity;
        (,, token0, token1, fee,,, liquidity,,,,) = INonfungiblePositionManager(positionManager).positions(tokenId);

        if (liquidity > 0) {
            INonfungiblePositionManager(positionManager)
                .decreaseLiquidity(
                    INonfungiblePositionManager.DecreaseLiquidityParams({
                    tokenId: tokenId, liquidity: liquidity, amount0Min: 0, amount1Min: 0, deadline: block.timestamp
                })
                );
        }

        INonfungiblePositionManager(positionManager)
            .collect(
                INonfungiblePositionManager.CollectParams({
                tokenId: tokenId, recipient: address(this), amount0Max: type(uint128).max, amount1Max: type(uint128).max
            })
            );
        INonfungiblePositionManager(positionManager).burn(tokenId);
    }

    function _mintPosition(
        address token0,
        address token1,
        uint24 fee,
        int24 tickLower,
        int24 tickUpper,
        uint256 amount0Desired,
        uint256 amount1Desired
    ) internal returns (uint256 newTokenId) {
        uint256 bal0 = IERC20(token0).balanceOf(address(this));
        uint256 bal1 = IERC20(token1).balanceOf(address(this));
        if (amount0Desired == 0 || amount0Desired > bal0) amount0Desired = bal0;
        if (amount1Desired == 0 || amount1Desired > bal1) amount1Desired = bal1;

        IERC20(token0).forceApprove(positionManager, amount0Desired);
        IERC20(token1).forceApprove(positionManager, amount1Desired);

        (newTokenId,,,) = INonfungiblePositionManager(positionManager)
            .mint(
                INonfungiblePositionManager.MintParams({
                token0: token0,
                token1: token1,
                fee: fee,
                tickLower: tickLower,
                tickUpper: tickUpper,
                amount0Desired: amount0Desired,
                amount1Desired: amount1Desired,
                amount0Min: 0,
                amount1Min: 0,
                recipient: address(this),
                deadline: block.timestamp
            })
            );
    }

    function addLiquidity(address token, uint256 amount0, uint256 amount1) external onlyKeeperOrAdmin nonReentrant {
        uint256 tokenId = tokenToPositionId[token];
        require(tokenId != 0, "Oja: unknown token");

        (,, address token0, address token1,,,,,,,,) = INonfungiblePositionManager(positionManager).positions(tokenId);

        if (amount0 > 0) {
            IERC20(token0).safeTransferFrom(msg.sender, address(this), amount0);
            IERC20(token0).forceApprove(positionManager, amount0);
        }
        if (amount1 > 0) {
            IERC20(token1).safeTransferFrom(msg.sender, address(this), amount1);
            IERC20(token1).forceApprove(positionManager, amount1);
        }

        INonfungiblePositionManager(positionManager)
            .increaseLiquidity(
                INonfungiblePositionManager.IncreaseLiquidityParams({
                tokenId: tokenId,
                amount0Desired: amount0,
                amount1Desired: amount1,
                amount0Min: 0,
                amount1Min: 0,
                deadline: block.timestamp
            })
            );

        emit LiquidityAdded(token, tokenId, amount0, amount1);
    }

    function removeLiquidity(address token, uint128 liquidityAmount) external onlyKeeperOrAdmin nonReentrant {
        uint256 tokenId = tokenToPositionId[token];
        require(tokenId != 0, "Oja: unknown token");
        require(liquidityAmount > 0, "Oja: zero liquidity");

        INonfungiblePositionManager(positionManager)
            .decreaseLiquidity(
                INonfungiblePositionManager.DecreaseLiquidityParams({
                tokenId: tokenId, liquidity: liquidityAmount, amount0Min: 0, amount1Min: 0, deadline: block.timestamp
            })
            );

        emit LiquidityRemoved(token, tokenId, liquidityAmount);
    }

    function collectFees(address token) external onlyKeeperOrAdmin nonReentrant {
        uint256 tokenId = tokenToPositionId[token];
        require(tokenId != 0, "Oja: unknown token");

        (uint256 amount0, uint256 amount1) = INonfungiblePositionManager(positionManager)
            .collect(
                INonfungiblePositionManager.CollectParams({
                tokenId: tokenId, recipient: address(this), amount0Max: type(uint128).max, amount1Max: type(uint128).max
            })
            );

        emit FeesCollected(token, tokenId, amount0, amount1);
    }

    function poolOf(address token) external view returns (address) {
        return tokenToPool[token];
    }

    event PoolRebalanced(address indexed token, uint256 indexed newTokenId, int24 tickLower, int24 tickUpper);
    event LiquidityAdded(address indexed token, uint256 indexed tokenId, uint256 amount0, uint256 amount1);
    event LiquidityRemoved(address indexed token, uint256 indexed tokenId, uint128 liquidity);
    event FeesCollected(address indexed token, uint256 indexed tokenId, uint256 amount0, uint256 amount1);
}
