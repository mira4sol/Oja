// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {ERC20} from "@openzeppelin/contracts/token/ERC20/ERC20.sol";
import {IOjaFactory} from "./interfaces/IOjaFactory.sol";

contract OjaToken is ERC20 {
    string public assetName;
    string public currency;
    address public factory;

    mapping(address => bool) public blacklisted;

    modifier onlyAdmin() {
        require(_isAdmin(msg.sender), "Oja: not admin");
        _;
    }

    modifier onlyAdminOrFactory() {
        require(msg.sender == factory || _isAdmin(msg.sender), "Oja: not admin");
        _;
    }

    function _isAdmin(address account) internal view returns (bool) {
        return IOjaFactory(factory).isAdmin(account);
    }

    constructor(
        string memory _assetName,
        string memory _symbol,
        string memory _currency,
        uint256 _initialSupply,
        address _factory
    ) ERC20(_assetName, _symbol) {
        require(_factory != address(0), "Oja: zero factory");
        bytes32 currencyHash = keccak256(bytes(_currency));
        require(currencyHash == keccak256("USD") || currencyHash == keccak256("NGN"), "Oja: bad currency");

        assetName = _assetName;
        currency = _currency;
        factory = _factory;
        _mint(msg.sender, _initialSupply);
    }

    function blacklist(address account) external onlyAdmin {
        blacklisted[account] = true;
        emit Blacklisted(account);
    }

    function removeBlacklist(address account) external onlyAdmin {
        blacklisted[account] = false;
        emit RemovedFromBlacklist(account);
    }

    function mint(address to, uint256 amount) external onlyAdminOrFactory {
        require(to != address(0) && amount > 0, "Oja: bad mint");
        _mint(to, amount);
        emit Minted(to, amount);
    }

    function burn(address from, uint256 amount) external onlyAdminOrFactory {
        require(from != address(0) && amount > 0, "Oja: bad burn");
        _burn(from, amount);
        emit Burned(from, amount);
    }

    /// @dev OZ v5 hook. Blocks blacklisted recipients only — senders can still transfer out.
    function _update(address from, address to, uint256 value) internal override {
        require(!blacklisted[to], "Oja: recipient is blacklisted");
        super._update(from, to, value);
    }

    event Blacklisted(address indexed account);
    event RemovedFromBlacklist(address indexed account);
    event Minted(address indexed to, uint256 amount);
    event Burned(address indexed from, uint256 amount);
}
