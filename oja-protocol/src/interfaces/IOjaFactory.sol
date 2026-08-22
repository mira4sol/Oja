// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

interface IOjaFactory {
    function admin() external view returns (address);
    function keeper() external view returns (address);
    function isAdmin(address account) external view returns (bool);
    function isKeeper(address account) external view returns (bool);
    function poolManager() external view returns (address);
    function mockUSDC() external view returns (address);
}
