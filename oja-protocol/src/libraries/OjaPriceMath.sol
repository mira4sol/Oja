// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

/// @notice Decimal-aware 1:1 human-price helpers for OjaToken (18) / MockUSDC (6) pools.
library OjaPriceMath {
    uint256 internal constant Q96 = 2 ** 96;

    /// @dev tick ≈ ln(1e12) / ln(1.0001)
    int24 internal constant TICK_PRICE_1E12 = 276324;
    int24 internal constant TICK_PRICE_1E_12 = -276324;

    /// @notice sqrtPriceX96 such that 1 human token0 = 1 human token1.
    function oneToOneSqrtPriceX96(uint8 decimals0, uint8 decimals1) internal pure returns (uint160) {
        if (decimals1 == decimals0) {
            return uint160(Q96);
        }
        if (decimals1 > decimals0) {
            uint256 exp = decimals1 - decimals0;
            require(exp % 2 == 0, "Oja: odd decimal gap");
            return uint160(Q96 * (10 ** (exp / 2)));
        } else {
            uint256 exp = decimals0 - decimals1;
            require(exp % 2 == 0, "Oja: odd decimal gap");
            return uint160(Q96 / (10 ** (exp / 2)));
        }
    }

    /// @notice Center a tick width around the 1:1 human price and snap to tick spacing.
    function alignTicks(uint160 sqrtPriceX96, int24 tickLower, int24 tickUpper, int24 spacing)
        internal
        pure
        returns (int24 alignedLower, int24 alignedUpper)
    {
        require(spacing > 0, "Oja: bad spacing");

        int24 width = tickUpper - tickLower;
        if (width <= 0) width = spacing * 2;

        int24 half = width / 2;
        half = (half / spacing) * spacing;
        if (half < spacing) half = spacing;

        int24 center;
        if (sqrtPriceX96 > uint160(Q96)) {
            center = TICK_PRICE_1E12;
        } else if (sqrtPriceX96 < uint160(Q96)) {
            center = TICK_PRICE_1E_12;
        } else {
            center = 0;
        }

        center = (center / spacing) * spacing;
        alignedLower = center - half;
        alignedUpper = center + half;
    }
}
