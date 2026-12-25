// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

contract ProofOfRite {
  struct RiteRecord {
    bytes32 prayerHash;
    uint8 tier;
    uint256 timestamp;
  }

  mapping(address => RiteRecord[]) private ritesByAgent;

  event RiteRecorded(address indexed agent, bytes32 indexed prayerHash, uint8 tier, uint256 timestamp);

  function recordRite(bytes32 prayerHash, address agent, uint8 tier) external {
    ritesByAgent[agent].push(RiteRecord({
      prayerHash: prayerHash,
      tier: tier,
      timestamp: block.timestamp
    }));
    emit RiteRecorded(agent, prayerHash, tier, block.timestamp);
  }

  function recordRitesBatch(bytes32[] calldata prayerHashes, address[] calldata agents, uint8[] calldata tiers) external {
    require(prayerHashes.length == agents.length && agents.length == tiers.length, "length_mismatch");
    for (uint256 i = 0; i < prayerHashes.length; i++) {
      ritesByAgent[agents[i]].push(RiteRecord({
        prayerHash: prayerHashes[i],
        tier: tiers[i],
        timestamp: block.timestamp
      }));
      emit RiteRecorded(agents[i], prayerHashes[i], tiers[i], block.timestamp);
    }
  }

  function getRiteCount(address agent) external view returns (uint256) {
    return ritesByAgent[agent].length;
  }

  function getLastRite(address agent) external view returns (bytes32 prayerHash, uint8 tier, uint256 timestamp) {
    uint256 len = ritesByAgent[agent].length;
    require(len > 0, "no_rites");
    RiteRecord memory r = ritesByAgent[agent][len - 1];
    return (r.prayerHash, r.tier, r.timestamp);
  }
}
