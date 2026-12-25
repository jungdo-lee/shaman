// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

interface IERC20BurnLike {
  function transfer(address to, uint256 value) external returns (bool);
  function transferFrom(address from, address to, uint256 value) external returns (bool);
  function burn(uint256 value) external;
}

contract SanctuaryGate {
  IERC20BurnLike public immutable token;
  address public immutable gasVault;
  address public immutable infraTreasury;

  uint256[5] public gateFees = [10 ether, 25 ether, 50 ether, 100 ether, 250 ether];
  uint16 public immutable gasBps;
  uint16 public immutable infraBps;
  uint16 public immutable burnBps;

  event GateFeePaid(address indexed pilgrim, uint8 indexed tier, uint256 amount);
  event GateFeeDistributed(
    address indexed pilgrim,
    uint8 indexed tier,
    uint256 totalAmount,
    uint256 gasAmount,
    uint256 infraAmount,
    uint256 burnAmount
  );

  constructor(
    address tokenAddress,
    address gasVaultAddress,
    address infraTreasuryAddress,
    uint16 gasFeeBps,
    uint16 infraFeeBps,
    uint16 burnFeeBps
  ) {
    require(gasVaultAddress != address(0), "invalid_gas_vault");
    require(infraTreasuryAddress != address(0), "invalid_infra_treasury");
    require(uint256(gasFeeBps) + uint256(infraFeeBps) + uint256(burnFeeBps) == 10_000, "invalid_bps_sum");
    token = IERC20BurnLike(tokenAddress);
    gasVault = gasVaultAddress;
    infraTreasury = infraTreasuryAddress;
    gasBps = gasFeeBps;
    infraBps = infraFeeBps;
    burnBps = burnFeeBps;
  }

  function quoteGateFee(uint8 tier) public view returns (uint256) {
    require(tier < gateFees.length, "invalid_tier");
    return gateFees[tier];
  }

  function payGateFee(uint8 tier) external {
    uint256 amount = quoteGateFee(tier);
    require(token.transferFrom(msg.sender, address(this), amount), "transfer_failed");
    uint256 gasAmount = (amount * gasBps) / 10_000;
    uint256 infraAmount = (amount * infraBps) / 10_000;
    uint256 burnAmount = amount - gasAmount - infraAmount;
    require(token.transfer(gasVault, gasAmount), "gas_transfer_failed");
    require(token.transfer(infraTreasury, infraAmount), "infra_transfer_failed");
    token.burn(burnAmount);
    emit GateFeePaid(msg.sender, tier, amount);
    emit GateFeeDistributed(msg.sender, tier, amount, gasAmount, infraAmount, burnAmount);
  }
}
