// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {ERC20} from "@openzeppelin/contracts/token/ERC20/ERC20.sol";

contract MockUSDC is ERC20 {
    // 1 billion USDC = 1_000_000_000 * 10^6
    uint256 public constant INITIAL_SUPPLY = 1_000_000_000 * 10 ** 6;

    address public admin;
    address public factory;

    modifier onlyAdmin() {
        require(msg.sender == admin, "MockUSDC: not admin");
        _;
    }

    modifier onlyAdminOrFactory() {
        require(msg.sender == admin || msg.sender == factory, "MockUSDC: not admin");
        _;
    }

    constructor(address _admin) ERC20("Mock USDC", "USDC") {
        require(_admin != address(0), "MockUSDC: zero admin");
        admin = _admin;
        factory = msg.sender;
        _mint(_admin, INITIAL_SUPPLY);
    }

    function decimals() public pure override returns (uint8) {
        return 6;
    }

    function distribute(address to, uint256 amount) external onlyAdminOrFactory {
        _transfer(admin, to, amount);
        emit Distributed(to, amount);
    }

    function mint(address to, uint256 amount) external onlyAdmin {
        _mint(to, amount);
    }

    function setAdmin(address newAdmin) external onlyAdmin {
        require(newAdmin != address(0), "MockUSDC: zero admin");
        admin = newAdmin;
    }

    event Distributed(address indexed to, uint256 amount);
}
