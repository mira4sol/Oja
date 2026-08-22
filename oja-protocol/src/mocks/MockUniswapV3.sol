// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {IERC20} from "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import {INonfungiblePositionManager} from "../interfaces/INonfungiblePositionManager.sol";

/// @notice Minimal Uniswap V3 factory/pool/NPM used on Monad testnet (official V3 is not deployed).
contract MockUniswapV3Factory {
    mapping(address => mapping(address => mapping(uint24 => address))) public getPool;
    mapping(uint24 => int24) public feeAmountTickSpacing;

    event PoolCreated(address indexed token0, address indexed token1, uint24 indexed fee, address pool);

    constructor() {
        feeAmountTickSpacing[500] = 10;
        feeAmountTickSpacing[3000] = 60;
        feeAmountTickSpacing[10000] = 200;
    }

    function createPool(address tokenA, address tokenB, uint24 fee) external returns (address pool) {
        require(tokenA != tokenB, "MockV3: identical");
        require(feeAmountTickSpacing[fee] != 0, "MockV3: bad fee");

        (address token0, address token1) = tokenA < tokenB ? (tokenA, tokenB) : (tokenB, tokenA);
        require(getPool[token0][token1][fee] == address(0), "MockV3: exists");

        pool = address(new MockUniswapV3Pool(token0, token1, fee, feeAmountTickSpacing[fee]));
        getPool[token0][token1][fee] = pool;
        getPool[token1][token0][fee] = pool;
        emit PoolCreated(token0, token1, fee, pool);
    }
}

contract MockUniswapV3Pool {
    address public immutable token0;
    address public immutable token1;
    uint24 public immutable fee;
    int24 public immutable tickSpacing;

    uint160 public sqrtPriceX96;
    int24 public tick;
    bool public unlocked = true;

    constructor(address _token0, address _token1, uint24 _fee, int24 _tickSpacing) {
        token0 = _token0;
        token1 = _token1;
        fee = _fee;
        tickSpacing = _tickSpacing;
    }

    function initialize(uint160 _sqrtPriceX96) external {
        require(sqrtPriceX96 == 0, "MockV3: initialized");
        require(_sqrtPriceX96 > 0, "MockV3: zero price");
        sqrtPriceX96 = _sqrtPriceX96;
        tick = _sqrtPriceX96 > uint160(2 ** 96)
            ? int24(276324)
            : _sqrtPriceX96 < uint160(2 ** 96) ? int24(-276324) : int24(0);
    }

    function slot0()
        external
        view
        returns (
            uint160 _sqrtPriceX96,
            int24 _tick,
            uint16 observationIndex,
            uint16 observationCardinality,
            uint16 observationCardinalityNext,
            uint8 feeProtocol,
            bool _unlocked
        )
    {
        return (sqrtPriceX96, tick, 0, 1, 1, 0, unlocked);
    }

    function setPrice(uint160 _sqrtPriceX96, int24 _tick) external {
        sqrtPriceX96 = _sqrtPriceX96;
        tick = _tick;
    }
}

contract MockNonfungiblePositionManager {
    struct Position {
        address owner;
        address token0;
        address token1;
        uint24 fee;
        int24 tickLower;
        int24 tickUpper;
        uint128 liquidity;
        uint128 tokensOwed0;
        uint128 tokensOwed1;
        uint256 deposited0;
        uint256 deposited1;
    }

    uint256 public nextId = 1;
    mapping(uint256 => Position) internal _positions;

    function ownerOf(uint256 tokenId) external view returns (address) {
        address owner = _positions[tokenId].owner;
        require(owner != address(0), "MockV3: no position");
        return owner;
    }

    function mint(INonfungiblePositionManager.MintParams calldata params)
        external
        payable
        returns (uint256 tokenId, uint128 liquidity, uint256 amount0, uint256 amount1)
    {
        require(block.timestamp <= params.deadline, "MockV3: expired");
        require(params.tickLower < params.tickUpper, "MockV3: ticks");

        // Keep leftovers on the caller so factory sendToken tests (and real V3) have remaining inventory.
        amount0 = params.amount0Desired / 2;
        amount1 = params.amount1Desired / 2;
        if (amount0 == 0 && params.amount0Desired > 0) amount0 = params.amount0Desired;
        if (amount1 == 0 && params.amount1Desired > 0) amount1 = params.amount1Desired;

        if (amount0 > 0) {
            require(IERC20(params.token0).transferFrom(msg.sender, address(this), amount0), "MockV3: t0");
        }
        if (amount1 > 0) {
            require(IERC20(params.token1).transferFrom(msg.sender, address(this), amount1), "MockV3: t1");
        }

        liquidity = uint128(amount0 + amount1);
        if (liquidity == 0) liquidity = 1;

        tokenId = nextId++;
        _positions[tokenId] = Position({
            owner: params.recipient,
            token0: params.token0,
            token1: params.token1,
            fee: params.fee,
            tickLower: params.tickLower,
            tickUpper: params.tickUpper,
            liquidity: liquidity,
            tokensOwed0: 0,
            tokensOwed1: 0,
            deposited0: amount0,
            deposited1: amount1
        });
    }

    function increaseLiquidity(INonfungiblePositionManager.IncreaseLiquidityParams calldata params)
        external
        payable
        returns (uint128 liquidity, uint256 amount0, uint256 amount1)
    {
        Position storage pos = _positions[params.tokenId];
        require(pos.owner != address(0), "MockV3: no position");
        require(block.timestamp <= params.deadline, "MockV3: expired");

        amount0 = params.amount0Desired;
        amount1 = params.amount1Desired;

        if (amount0 > 0) {
            require(IERC20(pos.token0).transferFrom(msg.sender, address(this), amount0), "MockV3: t0");
            pos.deposited0 += amount0;
        }
        if (amount1 > 0) {
            require(IERC20(pos.token1).transferFrom(msg.sender, address(this), amount1), "MockV3: t1");
            pos.deposited1 += amount1;
        }

        liquidity = uint128(amount0 + amount1);
        if (liquidity == 0) liquidity = 1;
        pos.liquidity += liquidity;
    }

    function decreaseLiquidity(INonfungiblePositionManager.DecreaseLiquidityParams calldata params)
        external
        payable
        returns (uint256 amount0, uint256 amount1)
    {
        Position storage pos = _positions[params.tokenId];
        require(pos.owner == msg.sender, "MockV3: not owner");
        require(params.liquidity <= pos.liquidity, "MockV3: liquidity");
        require(block.timestamp <= params.deadline, "MockV3: expired");

        if (pos.liquidity == 0) return (0, 0);

        amount0 = (pos.deposited0 * uint256(params.liquidity)) / uint256(pos.liquidity);
        amount1 = (pos.deposited1 * uint256(params.liquidity)) / uint256(pos.liquidity);

        pos.deposited0 -= amount0;
        pos.deposited1 -= amount1;
        pos.liquidity -= params.liquidity;
        pos.tokensOwed0 += uint128(amount0);
        pos.tokensOwed1 += uint128(amount1);
    }

    function collect(INonfungiblePositionManager.CollectParams calldata params)
        external
        payable
        returns (uint256 amount0, uint256 amount1)
    {
        Position storage pos = _positions[params.tokenId];
        require(pos.owner == msg.sender, "MockV3: not owner");

        amount0 = pos.tokensOwed0 > params.amount0Max ? params.amount0Max : pos.tokensOwed0;
        amount1 = pos.tokensOwed1 > params.amount1Max ? params.amount1Max : pos.tokensOwed1;

        pos.tokensOwed0 -= uint128(amount0);
        pos.tokensOwed1 -= uint128(amount1);

        if (amount0 > 0) {
            require(IERC20(pos.token0).transfer(params.recipient, amount0), "MockV3: t0 out");
        }
        if (amount1 > 0) {
            require(IERC20(pos.token1).transfer(params.recipient, amount1), "MockV3: t1 out");
        }
    }

    function burn(uint256 tokenId) external payable {
        Position storage pos = _positions[tokenId];
        require(pos.owner == msg.sender, "MockV3: not owner");
        require(pos.liquidity == 0, "MockV3: liquidity left");
        require(pos.tokensOwed0 == 0 && pos.tokensOwed1 == 0, "MockV3: owed");
        delete _positions[tokenId];
    }

    function positions(uint256 tokenId)
        external
        view
        returns (
            uint96 nonce,
            address operator,
            address token0,
            address token1,
            uint24 fee,
            int24 tickLower,
            int24 tickUpper,
            uint128 liquidity,
            uint256 feeGrowthInside0LastX128,
            uint256 feeGrowthInside1LastX128,
            uint128 tokensOwed0,
            uint128 tokensOwed1
        )
    {
        Position storage pos = _positions[tokenId];
        return (
            0,
            address(0),
            pos.token0,
            pos.token1,
            pos.fee,
            pos.tickLower,
            pos.tickUpper,
            pos.liquidity,
            0,
            0,
            pos.tokensOwed0,
            pos.tokensOwed1
        );
    }
}
