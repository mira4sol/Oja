// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {IERC20} from "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import {IERC20Metadata} from "@openzeppelin/contracts/token/ERC20/extensions/IERC20Metadata.sol";
import {SafeERC20} from "@openzeppelin/contracts/token/ERC20/utils/SafeERC20.sol";
import {MockUSDC} from "./MockUSDC.sol";
import {OjaToken} from "./OjaToken.sol";
import {OjaPoolManager} from "./OjaPoolManager.sol";
import {OjaPriceMath} from "./libraries/OjaPriceMath.sol";
import {IUniswapV3Factory} from "./interfaces/IUniswapV3Factory.sol";
import {IUniswapV3Pool} from "./interfaces/IUniswapV3Pool.sol";
import {INonfungiblePositionManager} from "./interfaces/INonfungiblePositionManager.sol";

contract OjaFactory {
    using SafeERC20 for IERC20;

    address public poolManager;
    address public mockUSDC;
    address public uniswapV3Factory;
    address public positionManager;

    mapping(address => bool) public isAdmin;
    mapping(address => bool) public isKeeper;
    address[] private _admins;
    address[] private _keepers;

    mapping(string => address) public tokenBySymbol;
    mapping(address => address) public tokenToPool;
    address[] public allTokens;

    modifier onlyAdmin() {
        require(isAdmin[msg.sender], "Oja: not admin");
        _;
    }

    constructor(address _uniswapV3Factory, address _positionManager, address _admin) {
        require(
            _uniswapV3Factory != address(0) && _positionManager != address(0) && _admin != address(0), "Oja: zero addr"
        );
        uniswapV3Factory = _uniswapV3Factory;
        positionManager = _positionManager;
        mockUSDC = address(new MockUSDC(_admin));
        _addAdmin(_admin);
        emit MockUSDCDeployed(mockUSDC);
    }

    /// @notice First-added admin. Kept for ABI compatibility; prefer `isAdmin` / `getAdmins`.
    function admin() public view returns (address) {
        return _admins.length == 0 ? address(0) : _admins[0];
    }

    /// @notice First-added keeper. Kept for ABI compatibility; prefer `isKeeper` / `getKeepers`.
    function keeper() public view returns (address) {
        return _keepers.length == 0 ? address(0) : _keepers[0];
    }

    function getAdmins() external view returns (address[] memory) {
        return _admins;
    }

    function getKeepers() external view returns (address[] memory) {
        return _keepers;
    }

    function adminCount() external view returns (uint256) {
        return _admins.length;
    }

    function keeperCount() external view returns (uint256) {
        return _keepers.length;
    }

    function launchAsset(
        string memory assetName,
        string memory assetSymbol,
        string memory currency,
        uint256 initialSupply,
        uint256 usdcSeedAmount,
        uint24 poolFee,
        uint160 initialSqrtPriceX96,
        int24 tickLower,
        int24 tickUpper
    ) external onlyAdmin returns (address token, address pool) {
        _validateLaunch(assetSymbol, currency, initialSupply, usdcSeedAmount);

        token = address(new OjaToken(assetName, assetSymbol, currency, initialSupply, address(this)));
        uint256 tokenId;
        (pool, tokenId) =
            _createSeededPool(token, initialSupply, usdcSeedAmount, poolFee, initialSqrtPriceX96, tickLower, tickUpper);

        OjaPoolManager(poolManager).registerPosition(token, pool, tokenId);
        tokenBySymbol[assetSymbol] = token;
        tokenToPool[token] = pool;
        allTokens.push(token);
        emit AssetLaunched(token, pool, assetSymbol, currency);
    }

    function _validateLaunch(
        string memory assetSymbol,
        string memory currency,
        uint256 initialSupply,
        uint256 usdcSeedAmount
    ) internal view {
        require(poolManager != address(0), "Oja: no pool manager");
        require(bytes(assetSymbol).length > 0, "Oja: empty symbol");
        require(tokenBySymbol[assetSymbol] == address(0), "Oja: symbol taken");
        require(initialSupply > 0 && usdcSeedAmount > 0, "Oja: zero seed");
        bytes32 currencyHash = keccak256(bytes(currency));
        require(currencyHash == keccak256("USD") || currencyHash == keccak256("NGN"), "Oja: bad currency");
    }

    function _createSeededPool(
        address token,
        uint256 initialSupply,
        uint256 usdcSeedAmount,
        uint24 poolFee,
        uint160 initialSqrtPriceX96,
        int24 tickLower,
        int24 tickUpper
    ) internal returns (address pool, uint256 tokenId) {
        (address token0, address token1) = token < mockUSDC ? (token, mockUSDC) : (mockUSDC, token);
        pool = IUniswapV3Factory(uniswapV3Factory).getPool(token0, token1, poolFee);
        if (pool == address(0)) {
            pool = IUniswapV3Factory(uniswapV3Factory).createPool(token0, token1, poolFee);
        }

        uint160 sqrtPriceX96 = _initPrice(pool, token0, token1, initialSqrtPriceX96);
        int24 spacing = IUniswapV3Factory(uniswapV3Factory).feeAmountTickSpacing(poolFee);
        if (spacing == 0) spacing = 10;
        (int24 lower, int24 upper) = OjaPriceMath.alignTicks(sqrtPriceX96, tickLower, tickUpper, spacing);
        tokenId = _mintSeed(token, token0, token1, poolFee, lower, upper, initialSupply, usdcSeedAmount);
    }

    function _initPrice(address pool, address token0, address token1, uint160 initialSqrtPriceX96)
        internal
        returns (uint160 sqrtPriceX96)
    {
        sqrtPriceX96 = initialSqrtPriceX96;
        uint160 oneToOne =
            OjaPriceMath.oneToOneSqrtPriceX96(IERC20Metadata(token0).decimals(), IERC20Metadata(token1).decimals());
        if (sqrtPriceX96 == 0 || sqrtPriceX96 == uint160(OjaPriceMath.Q96)) {
            sqrtPriceX96 = oneToOne;
        }

        (uint160 existingSqrt,,,,,,) = IUniswapV3Pool(pool).slot0();
        if (existingSqrt == 0) {
            IUniswapV3Pool(pool).initialize(sqrtPriceX96);
        } else {
            sqrtPriceX96 = existingSqrt;
        }
    }

    function _mintSeed(
        address token,
        address token0,
        address token1,
        uint24 poolFee,
        int24 lower,
        int24 upper,
        uint256 initialSupply,
        uint256 usdcSeedAmount
    ) internal returns (uint256 tokenId) {
        MockUSDC(mockUSDC).distribute(address(this), usdcSeedAmount);
        IERC20(token).forceApprove(positionManager, initialSupply);
        IERC20(mockUSDC).forceApprove(positionManager, usdcSeedAmount);

        uint256 amount0Desired = token0 == token ? initialSupply : usdcSeedAmount;
        uint256 amount1Desired = token1 == token ? initialSupply : usdcSeedAmount;

        (tokenId,,,) = INonfungiblePositionManager(positionManager)
            .mint(
                INonfungiblePositionManager.MintParams({
                token0: token0,
                token1: token1,
                fee: poolFee,
                tickLower: lower,
                tickUpper: upper,
                amount0Desired: amount0Desired,
                amount1Desired: amount1Desired,
                amount0Min: 0,
                amount1Min: 0,
                recipient: poolManager,
                deadline: block.timestamp
            })
            );
    }

    function sendUSDC(address to, uint256 amount) external onlyAdmin {
        require(to != address(0) && amount > 0, "Oja: bad send");
        MockUSDC(mockUSDC).distribute(to, amount);
        emit USDCSent(to, amount);
    }

    function sendToken(address token, address to, uint256 amount) external onlyAdmin {
        require(tokenToPool[token] != address(0), "Oja: unknown token");
        require(to != address(0) && amount > 0, "Oja: bad send");
        IERC20(token).safeTransfer(to, amount);
        emit TokenSent(token, to, amount);
    }

    function mintAsset(address token, address to, uint256 amount) external onlyAdmin {
        require(tokenToPool[token] != address(0), "Oja: unknown token");
        OjaToken(token).mint(to, amount);
    }

    function burnAsset(address token, address from, uint256 amount) external onlyAdmin {
        require(tokenToPool[token] != address(0), "Oja: unknown token");
        OjaToken(token).burn(from, amount);
    }

    /// @notice 1:1 human swap against leftover factory inventory + MockUSDC (6 vs 18 decimals).
    ///         Pulls USDC from `msg.sender`. Relayed investor buys must use `buyFor`.
    function swapExactUSDCForTokens(address token, uint256 usdcAmount, address recipient) external {
        _buyUsdcForTokens(token, usdcAmount, msg.sender, recipient);
    }

    /// @notice Admin-relayed buy: debit `investor` USDC, send tokens to `investor`.
    function buyFor(address token, uint256 usdcAmount, address investor) external onlyAdmin {
        _buyUsdcForTokens(token, usdcAmount, investor, investor);
    }

    function swapExactTokensForUSDC(address token, uint256 tokenAmount, address recipient) external {
        _sellTokensForUsdc(token, tokenAmount, msg.sender, recipient);
    }

    /// @notice Admin-relayed sell: debit `investor` tokens, send USDC to `investor`.
    function sellFor(address token, uint256 tokenAmount, address investor) external onlyAdmin {
        _sellTokensForUsdc(token, tokenAmount, investor, investor);
    }

    function _buyUsdcForTokens(address token, uint256 usdcAmount, address payer, address recipient) internal {
        require(tokenToPool[token] != address(0), "Oja: unknown token");
        require(usdcAmount > 0 && payer != address(0) && recipient != address(0), "Oja: bad swap");
        IERC20(mockUSDC).safeTransferFrom(payer, address(this), usdcAmount);
        uint256 tokensOut = usdcAmount * 10 ** 12;
        IERC20(token).safeTransfer(recipient, tokensOut);
        emit Swapped(mockUSDC, token, usdcAmount, tokensOut, recipient);
    }

    function _sellTokensForUsdc(address token, uint256 tokenAmount, address payer, address recipient) internal {
        require(tokenToPool[token] != address(0), "Oja: unknown token");
        require(tokenAmount > 0 && payer != address(0) && recipient != address(0), "Oja: bad swap");
        require(tokenAmount % (10 ** 12) == 0, "Oja: dust");
        IERC20(token).safeTransferFrom(payer, address(this), tokenAmount);
        uint256 usdcOut = tokenAmount / (10 ** 12);
        IERC20(mockUSDC).safeTransfer(recipient, usdcOut);
        emit Swapped(token, mockUSDC, tokenAmount, usdcOut, recipient);
    }

    function addAdmin(address account) external onlyAdmin {
        _addAdmin(account);
    }

    function removeAdmin(address account) external onlyAdmin {
        require(isAdmin[account], "Oja: not an admin");
        require(_admins.length > 1, "Oja: last admin");
        _remove(_admins, isAdmin, account);
        emit AdminRemoved(account, msg.sender);
    }

    function addKeeper(address account) external onlyAdmin {
        _addKeeper(account);
    }

    function removeKeeper(address account) external onlyAdmin {
        require(isKeeper[account], "Oja: not a keeper");
        _remove(_keepers, isKeeper, account);
        emit KeeperRemoved(account, msg.sender);
    }

    /// @dev Alias for addKeeper so existing deploy scripts keep working.
    function setKeeper(address account) external onlyAdmin {
        if (!isKeeper[account]) _addKeeper(account);
    }

    /// @dev Alias for addAdmin so existing scripts keep working.
    function setAdmin(address account) external onlyAdmin {
        if (!isAdmin[account]) _addAdmin(account);
    }

    function _addAdmin(address account) internal {
        require(account != address(0), "Oja: zero admin");
        require(!isAdmin[account], "Oja: already admin");
        isAdmin[account] = true;
        _admins.push(account);
        emit AdminAdded(account, msg.sender);
    }

    function _addKeeper(address account) internal {
        require(account != address(0), "Oja: zero keeper");
        require(!isKeeper[account], "Oja: already keeper");
        isKeeper[account] = true;
        _keepers.push(account);
        emit KeeperAdded(account, msg.sender);
    }

    function _remove(address[] storage list, mapping(address => bool) storage flags, address account) internal {
        flags[account] = false;
        uint256 n = list.length;
        for (uint256 i = 0; i < n; i++) {
            if (list[i] == account) {
                list[i] = list[n - 1];
                list.pop();
                break;
            }
        }
    }

    function setPoolManager(address _poolManager) external onlyAdmin {
        require(_poolManager != address(0), "Oja: zero manager");
        poolManager = _poolManager;
        emit PoolManagerUpdated(_poolManager);
    }

    function allTokensLength() external view returns (uint256) {
        return allTokens.length;
    }

    event MockUSDCDeployed(address indexed usdc);
    event AssetLaunched(address indexed token, address indexed pool, string symbol, string currency);
    event AdminAdded(address indexed account, address indexed addedBy);
    event AdminRemoved(address indexed account, address indexed removedBy);
    event KeeperAdded(address indexed account, address indexed addedBy);
    event KeeperRemoved(address indexed account, address indexed removedBy);
    event PoolManagerUpdated(address indexed poolManager);
    event USDCSent(address indexed to, uint256 amount);
    event TokenSent(address indexed token, address indexed to, uint256 amount);
    event Swapped(
        address indexed tokenIn,
        address indexed tokenOut,
        uint256 amountIn,
        uint256 amountOut,
        address indexed recipient
    );
}
