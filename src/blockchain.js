import { BrowserProvider, Contract, keccak256, toUtf8Bytes, isHexString } from "ethers";

export const ROLE = { NONE: 0, REGISTRAR: 1, REVENUE: 2, BANK: 3, COURT: 4, ADMIN: 5 };
export const LAND_REGISTRY_ABI = [
  "function roles(address) view returns (uint8)",
  "function registerLand(string landId,string recordHash,bytes32 ownerRefHash,address ownerWallet)",
  "function initiateSale(string landId,bytes32 buyerRefHash,address buyerWallet)",
  "function acceptSale(string landId,bytes32 buyerRefHash)",
  "function consentToSale(string landId)",
  "function confirmRevenue(string landId,bytes32 paymentReferenceHash)",
  "function finalizeSale(string landId)",
  "function cancelSale(string landId)",
  "function setLien(string landId,bool active)",
  "function setDispute(string landId,bool active)",
  "function setFrozen(string landId,bool frozen)",
  "function updateRecordHash(string landId,string recordHash)",
  "function getLand(string landId) view returns (string,bytes32,uint8,bool,bool,bool,uint64,uint64)",
  "function getSale(string landId) view returns (bytes32,address,address,address,uint8,uint64,uint64,bool)",
  "function getAuditCount(string landId) view returns (uint256)",
  "function getAuditEntry(string landId,uint256 index) view returns (tuple(bytes32 action,address actor,bytes32 dataHash,uint64 timestamp))"
];

export function hashReference(value, salt) {
  if (!value?.trim() || !salt?.trim()) throw new Error("Enter both a reference and a private salt.");
  return keccak256(toUtf8Bytes(`${value.trim()}:${salt.trim()}`));
}

export async function connectRegistry() {
  const address = import.meta.env.VITE_LAND_REGISTRY_ADDRESS;
  if (!address) throw new Error("Set VITE_LAND_REGISTRY_ADDRESS in frontend/.env and restart Vite.");
  if (!window.ethereum) throw new Error("MetaMask is not installed. Install MetaMask and reload this page.");
  const provider = new BrowserProvider(window.ethereum);
  await provider.send("eth_requestAccounts", []);
  const network = await provider.getNetwork();
  if (network.chainId !== 11155111n) throw new Error("Switch MetaMask to Sepolia test network.");
  const signer = await provider.getSigner();
  const contract = new Contract(address, LAND_REGISTRY_ABI, signer);
  const wallet = await signer.getAddress();
  const role = Number(await contract.roles(wallet));
  return { provider, signer, contract, wallet, role, address };
}

export function requireBytes32(value, label) {
  if (!isHexString(value, 32)) throw new Error(`${label} must be a 32-byte 0x-prefixed hex hash.`);
  return value;
}
