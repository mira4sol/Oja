// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {Test} from "forge-std/Test.sol";
import {OjaPriceMath} from "../src/libraries/OjaPriceMath.sol";

contract OjaPriceMathTest is Test {
    function test_oneToOne_usdcToken0_ojaToken1() public pure {
        uint160 sqrtP = OjaPriceMath.oneToOneSqrtPriceX96(6, 18);
        assertEq(sqrtP, uint160(OjaPriceMath.Q96 * 1e6));
    }

    function test_oneToOne_ojaToken0_usdcToken1() public pure {
        uint160 sqrtP = OjaPriceMath.oneToOneSqrtPriceX96(18, 6);
        assertEq(sqrtP, uint160(OjaPriceMath.Q96 / 1e6));
    }

    function test_alignTicks_around1e12() public pure {
        uint160 sqrtP = OjaPriceMath.oneToOneSqrtPriceX96(6, 18);
        (int24 lower, int24 upper) = OjaPriceMath.alignTicks(sqrtP, -10, 10, 10);
        assertEq(lower % 10, 0);
        assertEq(upper % 10, 0);
        assertTrue(lower < 276324 && upper > 276324);
    }
}
