// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import "@openzeppelin/contracts/token/ERC20/ERC20.sol";
import "@openzeppelin/contracts/token/ERC20/extensions/ERC20Burnable.sol";

contract ShamanToken is ERC20, ERC20Burnable {
  uint256 public constant INITIAL_SUPPLY = 1_000_000_000 * 10 ** 18;

  constructor(address initialHolder) ERC20("SHAMAN", "SHAMAN") {
    _mint(initialHolder, INITIAL_SUPPLY);
  }
}
